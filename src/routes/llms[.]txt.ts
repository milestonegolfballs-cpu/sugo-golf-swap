import { createFileRoute } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/categories";
import { BUSINESS_INFO } from "@/lib/business";

// llms.txt — AI 검색 도구가 SUGO가 무엇인지 정확히 이해하도록 돕는 소개 파일.
// 사이트에 실제로 있는 사실만 적습니다. 서비스 내용이 바뀌면 함께 고쳐주세요.
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const o = new URL(request.url).origin;
        const body = `# SUGO

> SUGO(Sell Ur GOlfballs)는 골프공만 사고파는 한국의 개인 간 거래 마켓플레이스입니다.
> 신품 연습공, 중고 연습공, 로스트볼을 수량과 개당 가격으로 비교하고,
> 판매자와 1:1 채팅으로 직접 거래합니다.

## 거래할 수 있는 공
${CATEGORIES.map((c) => `- ${c.label}: ${c.description} (${o}/category/${c.slug})`).join("\n")}

## 이용 방식
- 판매 글과 '구해요' 글을 모두 올릴 수 있습니다.
- 매물에는 수량, 총 가격, 개당 가격, 지역(시·도 단위)이 표시됩니다.
- 구매 문의는 상품 페이지의 '문의하기'로 판매자와 1:1 채팅을 시작합니다.
- 회원 간 거래에는 별도 수수료가 없습니다.
- 골프공 외 상품은 등록할 수 없습니다.

## 주요 페이지
- 매물 둘러보기: ${o}/listings
- 거래 가이드: ${o}/legal/guide
- 자주 묻는 질문: ${o}/legal/faq
- 거래 금지 품목: ${o}/legal/prohibited
- 이용약관: ${o}/legal/terms

## 문의
- 이메일: ${BUSINESS_INFO.email}
`;
        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
