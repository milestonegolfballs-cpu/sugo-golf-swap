import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/categories";

const STATIC_PATHS = [
  "/",
  "/listings",
  "/legal/guide",
  "/legal/faq",
  "/legal/notices",
  "/legal/prohibited",
  "/legal/terms",
  "/legal/privacy",
  "/legal/business",
];

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;

        // 판매 중인 매물 (최근 수정 순, 최대 5,000개)
        const { data: listings } = await supabase
          .from("listings")
          .select("id, updated_at, created_at")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(5000);

        const urls = [
          ...STATIC_PATHS.map((p) => ({ loc: `${origin}${p}`, lastmod: null as string | null })),
          ...CATEGORIES.map((c) => ({ loc: `${origin}/category/${c.slug}`, lastmod: null })),
          ...(listings ?? []).map((l) => ({
            loc: `${origin}/listings/${l.id}`,
            lastmod: (l.updated_at ?? l.created_at)?.slice(0, 10) ?? null,
          })),
        ];

        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urls
            .map(
              (u) =>
                `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`,
            )
            .join("\n") +
          "\n</urlset>\n";

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
