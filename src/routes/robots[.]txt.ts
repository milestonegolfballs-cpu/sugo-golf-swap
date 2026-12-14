import { createFileRoute } from "@tanstack/react-router";

// 검색엔진·AI 검색 크롤러 모두 공개 페이지를 읽을 수 있게 허용하고,
// 로그인이 필요한 개인 페이지만 제외합니다.
const PRIVATE_PATHS = [
  "/me",
  "/messages",
  "/favorites",
  "/sell",
  "/admin",
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/search",
];

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = new URL(request.url).origin;
        const body = [
          "User-agent: *",
          "Allow: /",
          ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`),
          "",
          `Sitemap: ${origin}/sitemap.xml`,
          "",
        ].join("\n");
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
