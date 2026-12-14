import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MobileShell } from "@/components/layout/MobileShell";
import {
  ListingCardHorizontal,
  type ListingPreview,
} from "@/components/listings/ListingCard";
import { CATEGORY_LABEL, type CategorySlug } from "@/lib/categories";

const CATEGORY_SEO_DESCRIPTION: Record<CategorySlug, string> = {
  new_practice:
    "박스 그대로의 신품 연습공을 개당 가격과 수량으로 비교하고 지역별로 직거래하세요.",
  used_practice:
    "연습장에서 쓰던 중고 연습공을 수량과 개당 가격으로 비교해 사고팔 수 있어요.",
  lost_ball:
    "라운드에서 회수한 로스트볼을 브랜드별로 찾아보세요. 타이틀리스트, 스릭슨 같은 브랜드 공을 중고 가격으로.",
};

export const Route = createFileRoute("/category/$slug")({
  head: ({ params }) => {
    const label = CATEGORY_LABEL[params.slug as CategorySlug] ?? "카테고리";
    const title = `${label} 사고팔기 — SUGO`;
    const description =
      CATEGORY_SEO_DESCRIPTION[params.slug as CategorySlug] ??
      "SUGO에서 골프공을 사고팔아 보세요.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const label = CATEGORY_LABEL[slug as CategorySlug] ?? "카테고리";

  const { data = [] } = useQuery({
    queryKey: ["category", slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("listings")
        .select(
          "id, title, price, price_per_ball, quantity, region, brand, photos, created_at, listing_type, category",
        )
        .eq("category", slug as CategorySlug)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(60);
      return (data ?? []) as ListingPreview[];
    },
  });

  return (
    <MobileShell>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-white px-2 py-3">
        <Link to="/" className="grid h-10 w-10 place-items-center" aria-label="뒤로">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-base font-bold">{label}</h1>
      </header>

      <div className="space-y-4 px-4 py-4">
        {data.length === 0 ? (
          <div className="px-2 py-20 text-center text-sm text-muted-foreground">
            아직 등록된 상품이 없어요.
          </div>
        ) : (
          data.map((l) => <ListingCardHorizontal key={l.id} listing={l} />)
        )}
      </div>
    </MobileShell>
  );
}
