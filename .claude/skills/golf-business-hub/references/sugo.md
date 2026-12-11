# SUGO — 골프공 중고거래 앱

- 레포: `sugo-golf-swap` (Lovable 연결, 스택은 `dev-stack.md`)
- 개념: 골프공(로스트볼·중고볼 등)을 개인/사업자가 사고파는 마켓
- 주요 기능: 회원가입·온보딩(지역, 판매자 유형), 매물 등록(사진, 브랜드, 제조사, 수량, 가격, 개당 가격), 검색·카테고리, 찜, 1:1 채팅, 관리자 대시보드, 약관·정책 페이지, 사업자정보 푸터, 광고 배너

## DB 테이블
- `profiles` — nickname, avatar_url, region, email, seller_type, business_type
- `listings` — title, description, region, brand, manufacturer, quantity, price, price_per_ball, photos[], is_active
- `favorites` — user_id, listing_id
- `conversations` — product_id, buyer_id, seller_id, 읽음 시각
- `messages` — conversation_id, sender_id, message(1~2000자)

## 모만딜과의 관계
- SUGO는 골프공 중심 C2C/소규모 B2B, 모만딜은 연습장 대상 B2B. 연습장 사장님이 SUGO에서 대량 골프공을 찾는다면 모만딜로 안내할 수 있다.
- 숏폼에서 골프공 소재(로스트볼 등급, 브랜드 비교)는 SUGO와 모만딜 모두에 쓸 수 있다.
