# -*- coding: utf-8 -*-
"""
바탕화면 정리 프로그램
- 바탕화면의 파일을 종류별 폴더(이미지, 문서, 영상 ...)로 자동 정리합니다.
- 실행 전에 미리보기로 어떤 파일이 어디로 옮겨지는지 확인할 수 있습니다.
- 바로가기(.lnk, .url)와 시스템 파일은 건드리지 않습니다.
- '되돌리기' 버튼으로 마지막 정리를 원래대로 복구할 수 있습니다.

실행: python desktop_organizer.py
(파이썬 3.8 이상, 추가 설치 필요 없음)
"""
import json
import os
import shutil
import sys
from datetime import datetime
from pathlib import Path

# ----------------------------------------------------------------------
# 설정
# ----------------------------------------------------------------------
TARGET_FOLDER_NAME = "정리된 파일"
LOG_FILE_NAME = ".정리기록.json"

CATEGORIES = {
    "이미지": {".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".heic", ".svg", ".tif", ".tiff", ".ico", ".raw"},
    "문서": {".pdf", ".doc", ".docx", ".hwp", ".hwpx", ".txt", ".rtf", ".odt", ".md",
             ".xls", ".xlsx", ".csv", ".ppt", ".pptx", ".key", ".pages", ".numbers"},
    "영상": {".mp4", ".mov", ".avi", ".mkv", ".wmv", ".flv", ".webm", ".m4v"},
    "음악": {".mp3", ".wav", ".flac", ".aac", ".m4a", ".ogg", ".wma"},
    "압축파일": {".zip", ".rar", ".7z", ".tar", ".gz", ".alz", ".egg"},
    "설치파일": {".exe", ".msi", ".dmg", ".pkg", ".apk"},
    "코드": {".py", ".js", ".ts", ".html", ".css", ".java", ".c", ".cpp", ".json", ".xml", ".sql", ".sh", ".bat"},
}
OTHER_CATEGORY = "기타"

# 절대 옮기지 않을 파일
SKIP_EXTENSIONS = {".lnk", ".url", ".ini", ".webloc", ".alias"}
SKIP_NAMES = {"desktop.ini", "thumbs.db", ".ds_store", ".localized"}


# ----------------------------------------------------------------------
# 핵심 로직 (화면과 분리되어 있음)
# ----------------------------------------------------------------------
def find_desktop() -> Path:
    """바탕화면 경로를 찾습니다 (OneDrive 바탕화면 포함)."""
    home = Path.home()
    candidates = []
    if sys.platform.startswith("win"):
        try:
            import winreg
            key = winreg.OpenKey(winreg.HKEY_CURRENT_USER,
                                 r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders")
            value, _ = winreg.QueryValueEx(key, "Desktop")
            candidates.append(Path(os.path.expandvars(value)))
        except OSError:
            pass
        onedrive = os.environ.get("OneDrive")
        if onedrive:
            candidates += [Path(onedrive) / "Desktop", Path(onedrive) / "바탕 화면"]
    candidates += [home / "Desktop", home / "바탕 화면", home / "바탕화면"]
    for c in candidates:
        if c.is_dir():
            return c
    return home


def category_for(path: Path) -> str:
    ext = path.suffix.lower()
    for name, exts in CATEGORIES.items():
        if ext in exts:
            return name
    return OTHER_CATEGORY


def unique_destination(dest: Path, reserved: set) -> Path:
    """같은 이름의 파일이 있으면 '이름 (1).확장자' 형태로 바꿉니다."""
    if not dest.exists() and dest not in reserved:
        return dest
    stem, suffix, n = dest.stem, dest.suffix, 1
    while True:
        candidate = dest.with_name(f"{stem} ({n}){suffix}")
        if not candidate.exists() and candidate not in reserved:
            return candidate
        n += 1


def plan_moves(desktop: Path, include_folders: bool = False, by_month: bool = False):
    """옮길 목록을 만듭니다: [(원래경로, 새경로, 분류), ...]"""
    target_root = desktop / TARGET_FOLDER_NAME
    moves, reserved = [], set()
    for item in sorted(desktop.iterdir(), key=lambda p: p.name.lower()):
        name_lower = item.name.lower()
        if item == target_root or name_lower in SKIP_NAMES or item.name.startswith(("~$", ".")):
            continue
        if item.is_symlink() or item.suffix.lower() in SKIP_EXTENSIONS:
            continue
        if item.is_dir():
            if not include_folders:
                continue
            cat = "폴더"
        elif item.is_file():
            cat = category_for(item)
        else:
            continue
        folder = target_root / cat
        if by_month:
            month = datetime.fromtimestamp(item.stat().st_mtime).strftime("%Y-%m")
            folder = folder / month
        dest = unique_destination(folder / item.name, reserved)
        reserved.add(dest)
        moves.append((item, dest, cat))
    return moves


def execute_moves(desktop: Path, moves):
    """파일을 옮기고, 되돌리기용 기록을 남깁니다. (성공 수, 실패 목록) 반환"""
    done, failed = [], []
    for src, dest, _cat in moves:
        try:
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(src), str(dest))
            done.append({"from": str(src), "to": str(dest)})
        except Exception as e:  # 사용 중인 파일 등
            failed.append((src.name, str(e)))
    if done:
        log_path = desktop / TARGET_FOLDER_NAME / LOG_FILE_NAME
        history = load_history(desktop)
        history.append({"time": datetime.now().isoformat(timespec="seconds"), "moves": done})
        log_path.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf-8")
    return len(done), failed


def load_history(desktop: Path):
    log_path = desktop / TARGET_FOLDER_NAME / LOG_FILE_NAME
    if log_path.exists():
        try:
            return json.loads(log_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return []
    return []


def undo_last(desktop: Path):
    """마지막 정리를 되돌립니다. (복구 수, 실패 목록) 반환, 기록 없으면 None"""
    history = load_history(desktop)
    if not history:
        return None
    last = history.pop()
    restored, failed = 0, []
    for m in reversed(last["moves"]):
        src, dest = Path(m["to"]), Path(m["from"])
        try:
            if not src.exists():
                raise FileNotFoundError("정리된 위치에 파일이 없습니다")
            if dest.exists():
                dest = unique_destination(dest, set())
            shutil.move(str(src), str(dest))
            restored += 1
        except Exception as e:
            failed.append((src.name, str(e)))
    log_path = desktop / TARGET_FOLDER_NAME / LOG_FILE_NAME
    log_path.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf-8")
    remove_empty_dirs(desktop / TARGET_FOLDER_NAME)
    return restored, failed


def remove_empty_dirs(root: Path):
    if not root.is_dir():
        return
    for d in sorted((p for p in root.rglob("*") if p.is_dir()), key=lambda p: len(p.parts), reverse=True):
        try:
            d.rmdir()
        except OSError:
            pass
    remaining = [p for p in root.iterdir() if p.name != LOG_FILE_NAME]
    if not remaining:
        log = root / LOG_FILE_NAME
        if log.exists() and load_history(root.parent) == []:
            log.unlink()
        try:
            root.rmdir()
        except OSError:
            pass


# ----------------------------------------------------------------------
# 화면 (tkinter)
# ----------------------------------------------------------------------
def run_gui():
    import tkinter as tk
    from tkinter import ttk, filedialog, messagebox

    root = tk.Tk()
    root.title("바탕화면 정리 프로그램")
    root.geometry("760x540")
    root.minsize(600, 400)

    desktop_var = tk.StringVar(value=str(find_desktop()))
    folders_var = tk.BooleanVar(value=False)
    month_var = tk.BooleanVar(value=False)
    status_var = tk.StringVar(value="'미리보기'를 눌러 정리될 파일을 확인하세요.")
    state = {"moves": []}

    # 상단: 경로 선택
    top = ttk.Frame(root, padding=10)
    top.pack(fill="x")
    ttk.Label(top, text="정리할 폴더:").pack(side="left")
    ttk.Entry(top, textvariable=desktop_var).pack(side="left", fill="x", expand=True, padx=6)

    def choose():
        d = filedialog.askdirectory(initialdir=desktop_var.get())
        if d:
            desktop_var.set(d)
            preview()
    ttk.Button(top, text="찾아보기…", command=choose).pack(side="left")

    # 옵션
    opts = ttk.Frame(root, padding=(10, 0))
    opts.pack(fill="x")
    ttk.Checkbutton(opts, text="폴더도 함께 정리", variable=folders_var, command=lambda: preview()).pack(side="left")
    ttk.Checkbutton(opts, text="월별로 나누기 (예: 이미지/2026-12)", variable=month_var,
                    command=lambda: preview()).pack(side="left", padx=12)

    # 목록
    mid = ttk.Frame(root, padding=10)
    mid.pack(fill="both", expand=True)
    tree = ttk.Treeview(mid, columns=("name", "cat", "dest"), show="headings")
    tree.heading("name", text="파일 이름")
    tree.heading("cat", text="분류")
    tree.heading("dest", text="옮겨질 위치")
    tree.column("name", width=260)
    tree.column("cat", width=80, anchor="center")
    tree.column("dest", width=360)
    sb = ttk.Scrollbar(mid, orient="vertical", command=tree.yview)
    tree.configure(yscrollcommand=sb.set)
    tree.pack(side="left", fill="both", expand=True)
    sb.pack(side="right", fill="y")

    # 하단 버튼
    bottom = ttk.Frame(root, padding=10)
    bottom.pack(fill="x")
    ttk.Label(bottom, textvariable=status_var).pack(side="left")

    def get_desktop():
        d = Path(desktop_var.get()).expanduser()
        if not d.is_dir():
            messagebox.showerror("오류", f"폴더를 찾을 수 없습니다:\n{d}")
            return None
        return d

    def preview():
        d = get_desktop()
        if not d:
            return
        tree.delete(*tree.get_children())
        moves = plan_moves(d, folders_var.get(), month_var.get())
        state["moves"] = moves
        for src, dest, cat in moves:
            tree.insert("", "end", values=(src.name, cat, str(dest.relative_to(d))))
        counts = {}
        for _, _, cat in moves:
            counts[cat] = counts.get(cat, 0) + 1
        summary = ", ".join(f"{k} {v}" for k, v in counts.items())
        status_var.set(f"정리할 항목 {len(moves)}개" + (f"  ({summary})" if summary else " - 이미 깔끔합니다!"))

    def organize():
        d = get_desktop()
        if not d:
            return
        preview()
        moves = state["moves"]
        if not moves:
            messagebox.showinfo("알림", "정리할 파일이 없습니다.")
            return
        if not messagebox.askyesno("확인", f"{len(moves)}개 항목을 '{TARGET_FOLDER_NAME}' 폴더로 정리할까요?\n"
                                           "(나중에 '되돌리기'로 복구할 수 있습니다)"):
            return
        ok, failed = execute_moves(d, moves)
        msg = f"{ok}개 항목을 정리했습니다."
        if failed:
            msg += "\n\n옮기지 못한 파일 (사용 중일 수 있음):\n" + "\n".join(f"- {n}" for n, _ in failed[:15])
        messagebox.showinfo("완료", msg)
        preview()

    def undo():
        d = get_desktop()
        if not d:
            return
        history = load_history(d)
        if not history:
            messagebox.showinfo("알림", "되돌릴 정리 기록이 없습니다.")
            return
        last = history[-1]
        if not messagebox.askyesno("되돌리기", f"{last['time']}에 정리한 {len(last['moves'])}개 항목을\n"
                                              "원래 위치로 되돌릴까요?"):
            return
        restored, failed = undo_last(d)
        msg = f"{restored}개 항목을 원래 위치로 되돌렸습니다."
        if failed:
            msg += "\n\n복구하지 못한 파일:\n" + "\n".join(f"- {n}" for n, _ in failed[:15])
        messagebox.showinfo("완료", msg)
        preview()

    def open_folder():
        d = get_desktop()
        if not d:
            return
        target = d / TARGET_FOLDER_NAME
        if not target.exists():
            messagebox.showinfo("알림", "아직 정리된 파일이 없습니다.")
            return
        if sys.platform.startswith("win"):
            os.startfile(target)
        elif sys.platform == "darwin":
            os.system(f'open "{target}"')
        else:
            os.system(f'xdg-open "{target}"')

    ttk.Button(bottom, text="정리 폴더 열기", command=open_folder).pack(side="right", padx=3)
    ttk.Button(bottom, text="되돌리기", command=undo).pack(side="right", padx=3)
    ttk.Button(bottom, text="정리하기", command=organize).pack(side="right", padx=3)
    ttk.Button(bottom, text="미리보기", command=preview).pack(side="right", padx=3)

    preview()
    root.mainloop()


if __name__ == "__main__":
    run_gui()
