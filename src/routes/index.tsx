import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronRight } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MobileShell } from "@/components/layout/MobileShell";
import {
  ListingCardVertical,
  ListingCardHorizontal,
  WantedChip,
  type ListingPreview,
} from "@/components/listings/ListingCard";
import { CATEGORIES } from "@/lib/categories";
import { SugoLogo } from "@/components/brand/SugoLogo";
import { HeroBall } from "@/components/home/HeroBall";
import { BusinessInfoFooter } from "@/components/layout/BusinessInfoFooter";
import { AdBanner } from "@/components/layout/AdBanner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SUGO — 골프공 마켓플레이스" },
      {
        name: "description",
        content: "신품, 중고, 로스트볼까지. SUGO에서 골프공을 사고팔아 보세요.",
      },
      { property: "og:title", content: "SUGO — 골프공 마켓플레이스" },
      {
        property: "og:description",
        content: "골프공을 사고, 팔고, 다시 연결하세요.",
      },
    ],
  }),
  component: HomePage,
});

const COLS =
  "id, title, price, price_per_ball, quantity, region, brand, photos, created_at, listing_type, category";

async function fetchHomeData() {
  const [wanted, recommended, recent] = await Promise.all([
    supabase
      .from("listings")
      .select(COLS)
      .eq("listing_type", "want")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("listings")
      .select(COLS)
      .eq("listing_type", "sell")
      .eq("is_active", true)
      .not("price_per_ball", "is", null)
      .order("price_per_ball", { ascending: true })
      .limit(10),
    supabase
      .from("listings")
      .select(COLS)
      .eq("listing_type", "sell")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  return {
    wanted: (wanted.data ?? []) as ListingPreview[],
    recommended: (recommended.data ?? []) as ListingPreview[],
    recent: (recent.data ?? []) as ListingPreview[],
  };
}

function HomePage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const { data } = useQuery({ queryKey: ["home"], queryFn: fetchHomeData });
  const wanted = data?.wanted ?? [];
  const recommended = data?.recommended ?? [];
  const recent = data?.recent ?? [];

  return (
    <MobileShell>
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="SUGO 홈">
            <SugoLogo size="md" />
          </Link>
          <Link
            to="/search"
            aria-label="검색"
            className="grid h-10 w-10 place-items-center rounded-full text-foreground"
          >
            <Search className="h-5 w-5" strokeWidth={1.8} />
          </Link>
        </div>
      </header>

      {/* Hero — 연습장 매트 위의 세 가지 공이 곧 카테고리 메뉴입니다 */}
      <section className="range-mat px-5 pb-12 pt-8 text-white">
        <h1 className="text-[30px] font-extrabold leading-[1.25] tracking-[-0.02em]">
          수고한 골프공의
          <br />
          새로운 시작
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-white/75">
          연습공부터 로스트볼까지, 필요한 만큼 사고 남는 만큼 파세요.
        </p>

        <nav aria-label="카테고리" className="mt-7 grid grid-cols-3 gap-2">
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.slug}
              to="/category/$slug"
              params={{ slug: c.slug }}
              className="group flex flex-col items-center rounded-2xl py-2 outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span
                className="ball-drop transition-transform group-active:scale-95"
                style={{ animationDelay: `${120 + i * 140}ms` }}
              >
                <HeroBall slug={c.slug} />
              </span>
              {/* 매트에 닿는 그림자 */}
              <span className="-mt-1 h-1.5 w-12 rounded-full bg-black/30 blur-[2px]" />
              <span className="mt-2.5 text-[14px] font-bold">{c.label}</span>
            </Link>
          ))}
        </nav>
      </section>

      {/* 검색창은 매트 아래 가장자리에 걸쳐 놓입니다 */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const query = q.trim();
          navigate({ to: "/search", search: query ? { q: query } : {} });
        }}
        className="relative z-10 mx-4 -mt-7 flex items-center gap-2 rounded-2xl bg-white px-4 py-3.5 shadow-elevated ring-1 ring-border focus-within:ring-2 focus-within:ring-primary"
      >
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="브랜드나 모델명으로 검색 (예: 프로V1)"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          aria-label="골프공 검색"
        />
      </form>

      {/* 구해요 안내 */}
      <Link
        to="/sell"
        className="mx-4 mt-5 flex items-center gap-3 rounded-2xl border border-border bg-white px-4 py-3.5"
      >
        <PinFlag />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold text-foreground">찾는 공이 안 보이나요?</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            구해요 글을 올리면 판매자가 먼저 연락해요
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
      </Link>

      {/* 구해요 row */}
      {wanted.length > 0 && (
        <section className="mt-8">
          <SectionHeader title="구해요" />
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
            {wanted.map((l) => (
              <WantedChip key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended */}
      <section className="mt-8">
        <SectionHeader title="개당 가격이 낮은 공" />
        {recommended.length > 0 ? (
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
            {recommended.map((l) => (
              <ListingCardVertical key={l.id} listing={l} />
            ))}
          </div>
        ) : (
          <EmptyHint />
        )}
      </section>

      {/* 광고 슬롯 — 트래픽 확보 후 광고 소재를 children으로 채워주세요.
          지금처럼 비어 있으면 아무것도 렌더링되지 않습니다. */}
      <AdBanner slot="home-mid" className="mt-8" />

      {/* Recent */}
      <section className="mt-8">
        <SectionHeader title="최근 등록" hideMore />
        {recent.length > 0 ? (
          <div className="space-y-3 px-4">
            {recent.map((l) => (
              <ListingCardHorizontal key={l.id} listing={l} />
            ))}
          </div>
        ) : (
          <EmptyHint />
        )}
      </section>

      <BusinessInfoFooter />

      <div className="h-6" />
    </MobileShell>
  );
}

function SectionHeader({ title, hideMore }: { title: string; hideMore?: boolean }) {
  return (
    <div className="mb-3 flex items-center justify-between px-4">
      <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
      {!hideMore && (
        <Link to="/listings" className="text-xs text-muted-foreground">
          전체보기
        </Link>
      )}
    </div>
  );
}

function EmptyHint() {
  return (
    <div className="mx-4 rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted-foreground">
      아직 등록된 공이 없어요.
      <br />
      <Link to="/sell" className="mt-2 inline-block font-semibold text-primary">
        첫 판매 글 올리기
      </Link>
    </div>
  );
}

/** 구해요를 나타내는 핀 깃발 */
function PinFlag() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
      <line x1="8" y1="3" x2="8" y2="25" stroke="#1C2420" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 4 L22 8.5 L9 13 Z" fill="#F4C430" stroke="#1C2420" strokeWidth="1.2" strokeLinejoin="round" />
      <ellipse cx="8" cy="25" rx="5" ry="1.6" fill="#1C2420" opacity="0.15" />
    </svg>
  );
}
