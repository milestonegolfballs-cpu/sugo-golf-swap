import { supabase } from "@/integrations/supabase/client";
import { CATEGORY_LABEL, type CategorySlug } from "@/lib/categories";
import { formatKRW } from "@/lib/format";

export const SITE_NAME = "SUGO";

/** 상품 상세 페이지의 검색·공유용 정보. 실패해도 페이지는 정상 동작해야 하므로 null을 돌려줍니다. */
export type ListingSeo = {
  id: string;
  title: string;
  description: string;
  image: string | null;
  price: number | null;
  isWanted: boolean;
  isActive: boolean;
  brand: string | null;
  category: CategorySlug | null;
};

export async function fetchListingSeo(id: string): Promise<ListingSeo | null> {
  try {
    const { data } = await supabase
      .from("listings")
      .select(
        "id, title, description, photos, price, price_per_ball, quantity, region, brand, category, listing_type, is_active",
      )
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;

    const category = (data.category as CategorySlug | null) ?? null;
    const isWanted = data.listing_type === "want";
    const facts = [
      category ? CATEGORY_LABEL[category] : null,
      data.brand,
      data.quantity ? `${data.quantity}개` : null,
      data.price_per_ball ? `개당 ${formatKRW(data.price_per_ball)}` : null,
      data.region,
    ].filter(Boolean);
    const lead = `${isWanted ? "구해요" : formatKRW(data.price)} · ${facts.join(" · ")}`;
    const body = (data.description ?? "").replace(/\s+/g, " ").trim();
    const description = (body ? `${lead}. ${body}` : lead).slice(0, 155);

    return {
      id: data.id,
      title: data.title,
      description,
      image: data.photos?.[0] ?? null,
      price: data.price,
      isWanted,
      isActive: data.is_active,
      brand: data.brand,
      category,
    };
  } catch {
    return null;
  }
}

/** schema.org Product JSON-LD — 판매 글에만 붙입니다. */
export function listingJsonLd(l: ListingSeo, url?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: l.title,
    description: l.description,
    ...(l.image ? { image: [l.image] } : {}),
    ...(l.brand ? { brand: { "@type": "Brand", name: l.brand } } : {}),
    ...(l.category ? { category: CATEGORY_LABEL[l.category] } : {}),
    ...(l.price != null
      ? {
          offers: {
            "@type": "Offer",
            price: l.price,
            priceCurrency: "KRW",
            availability: l.isActive
              ? "https://schema.org/InStock"
              : "https://schema.org/SoldOut",
            ...(url ? { url } : {}),
          },
        }
      : {}),
  };
}
