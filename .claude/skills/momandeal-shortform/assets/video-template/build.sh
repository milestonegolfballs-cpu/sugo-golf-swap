#!/usr/bin/env bash
# 사용법: build.sh <작업폴더(index.html 있는 곳)> <출력.mp4> [초=13]
set -euo pipefail
D=$(cd "$1" && pwd); OUT=$2; SEC=${3:-13}
cd "$D"
[ -f bhs.ttf ] || curl -fsSL -o bhs.ttf https://fonts.gstatic.com/s/blackhansans/v24/ea8Aad44WunzF9a-dL6toA8r8nqV.ttf
if [ ! -f Pretendard-Bold.otf ]; then
  curl -fsSL -o /tmp/pretendard.zip https://github.com/orioncactus/pretendard/releases/download/v1.3.9/Pretendard-1.3.9.zip
  unzip -o -j -q /tmp/pretendard.zip "public/static/Pretendard-SemiBold.otf" "public/static/Pretendard-Bold.otf" "public/static/Pretendard-ExtraBold.otf" -d .
fi
rm -rf frames; SEC=$SEC node "$(dirname "$0")/render.cjs" "$D"
ffmpeg -loglevel error -y -framerate 30 -i frames/f%04d.png -f lavfi -i anullsrc=r=44100:cl=stereo -t "$SEC" \
  -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -shortest -movflags +faststart "$OUT"
echo "done: $OUT"
