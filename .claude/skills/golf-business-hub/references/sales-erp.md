# 영업관리앱 & ERP

사용자가 Claude와 함께 직접 만든 앱들이고, 현재는 **사용자 혼자 쓰는 내부 도구**다. 그래서:
- 화려한 권한 체계보다 **빠른 입력과 한눈에 보기**가 우선이다.
- 단, 나중에 직원이나 모만딜과 연동할 가능성을 고려해 테이블 구조는 깔끔하게 유지한다.
- 실제 코드/스키마가 있는 레포가 있으면 먼저 읽고 그 구조를 따른다. 아래는 없을 때의 기본안이다.

## 영업관리앱 (CRM) — 누구를, 언제, 어떻게 만났나

| 테이블 | 주요 필드 | 메모 |
|---|---|---|
| accounts (거래처) | name, type(`range`연습장/`supplier`업체), region, phone, address, status(`lead`/`contacted`/`meeting`/`won`/`lost`), source(`reels`/`shorts`/`visit`/`referral`/`app`) | source로 숏폼 유입 효과를 측정 |
| contacts (담당자) | account_id, name, role, phone | |
| activities (영업활동) | account_id, kind(`call`/`visit`/`dm`/`message`), memo, next_action, next_action_date | "오늘 할 일" 화면의 기반 |
| quotes (견적) | account_id, items(jsonb), total, status | 수주 시 ERP 주문으로 넘김 |

핵심 화면: 오늘 연락할 곳 / 파이프라인(단계별 칸반) / 지역별 지도·목록 / 채널별 유입 통계.

## ERP — 주문 이후의 돈과 물건

| 테이블 | 주요 필드 |
|---|---|
| products (상품) | name, category, unit, cost, price, supplier_account_id |
| orders (주문) | account_id, quote_id, status(`ordered`/`shipped`/`delivered`/`paid`), order_date |
| order_items | order_id, product_id, qty, unit_price |
| inventory_moves (재고 입출고) | product_id, qty(+입고/-출고), reason, ref_order_id |
| payments (정산) | order_id, amount, method, paid_at, tax_invoice_issued |

재고 수량은 별도 숫자 컬럼보다 `inventory_moves` 합계로 계산하는 것을 권장한다 — 수정 이력이 남고 숫자가 안 맞을 때 추적할 수 있기 때문이다.

## 연결 규칙
- 견적(quotes) 수주 → ERP 주문(orders) 자동 생성 버튼
- 주문 완료·정산 → 거래처 status `won` 유지, 재주문 알림 날짜 계산
- 금액은 원 단위 정수(INTEGER)로 저장, 표시할 때만 `1,234,000원` 포맷
- 날짜는 `timestamptz`, 화면은 한국 시간

## 작업 방식
1. 요청 기능을 "어떤 화면에서 무엇을 누르면 무엇이 저장되는가" 한 문단으로 먼저 확인
2. 필요한 테이블/컬럼 변경 → 화면 → 검증 순으로 작게 진행
3. 기술 스택·배포 주의사항은 `dev-stack.md`
