import type { CategorySlug } from "@/lib/categories";

// 메인 화면 히어로에 놓이는 큰 골프공 일러스트.
// 카테고리마다 실제 공의 차이를 그대로 그립니다.
// - 신품 연습공: 깨끗한 흰 공
// - 중고 연습공: 연습장 공 특유의 빨간 띠
// - 로스트볼: 물·흙에 닿아 살짝 바랜 공
const DIMPLES: [number, number][] = [
  [50, 22], [36, 27], [64, 27], [26, 39], [50, 35], [74, 39],
  [38, 47], [62, 47], [22, 54], [50, 58], [78, 54], [32, 66],
  [68, 66], [44, 74], [56, 74], [50, 86], [28, 80], [72, 80],
];

export function HeroBall({ slug, size = 84 }: { slug: CategorySlug; size?: number }) {
  const id = `ball-${slug}`;
  const base = slug === "lost_ball" ? "#ECEAE0" : "#FFFFFF";
  const shade = slug === "lost_ball" ? "#BDB9A6" : "#C9D0CC";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="drop-shadow-[0_6px_6px_rgba(0,0,0,0.28)]"
    >
      <defs>
        <radialGradient id={`${id}-shade`} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor={base} />
          <stop offset="62%" stopColor={base} />
          <stop offset="100%" stopColor={shade} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>

      <circle cx="50" cy="50" r="46" fill={`url(#${id}-shade)`} />

      <g clipPath={`url(#${id}-clip)`}>
        {slug === "used_practice" && (
          <rect x="0" y="44" width="100" height="11" fill="#C8372D" opacity="0.92" />
        )}
        {slug === "lost_ball" && (
          <>
            <ellipse cx="70" cy="74" rx="26" ry="14" fill="#8C8466" opacity="0.18" />
            <ellipse cx="24" cy="30" rx="10" ry="6" fill="#8C8466" opacity="0.12" />
          </>
        )}
        <g fill="#000" opacity={slug === "lost_ball" ? 0.1 : 0.07}>
          {DIMPLES.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" />
          ))}
        </g>
      </g>

      {/* 하이라이트 */}
      <ellipse cx="36" cy="28" rx="11" ry="7" fill="#fff" opacity="0.7" />
    </svg>
  );
}
