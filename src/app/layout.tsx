import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import VercelSpeedInsights from "@/components/VercelSpeedInsights";

export const metadata: Metadata = {
  title: "꼬리달기",
  description: "꼬리달러 가보자고",
};

  type Season = "spring" | "summer" | "autumn" | "winter";

  const SEASON_THEME_COLOR: Record<Season, string> = {
    spring: "#fdf4f6",
    summer: "#f2fbf3",
    autumn: "#fbf1e6",
    winter: "#f3f6f9",
  };

const KST_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  month: "numeric",
});

/**
 * 계절별 배색은 public/style.css 의 [data-season="..."] 블록에 미리 정의되어 있다.
 * KST(Asia/Seoul) 기준 월에 따라 자동으로 계절 테마를 적용한다.
 * - 12, 1, 2월: winter
 * - 3, 4, 5월: spring
 * - 6, 7, 8월: summer
 * - 9, 10, 11월: autumn
 */
function getCurrentSeason(date: Date = new Date()): Season {
  const month = Number(KST_MONTH_FORMATTER.format(date));
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export function generateViewport(): Viewport {
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: SEASON_THEME_COLOR[getCurrentSeason()],
  };
}

const PRETENDARD_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css";

/**
 * Pretendard CSS는 렌더-블로킹이 되지 않도록 동적으로 삽입한다.
 * - `preconnect` + `preload`로 빠르게 시작
 * - 실제 stylesheet 태그는 CSR 이후 주입(또는 `<noscript>` 폴백)
 * 그동안 시스템 폰트(Apple SD Gothic Neo, system-ui)가 사용된다.
 */
const LOAD_PRETENDARD = `
(function(){
  var l=document.createElement('link');
  l.rel='stylesheet';
  l.href=${JSON.stringify(PRETENDARD_CSS)};
  l.media='all';
  document.head.appendChild(l);
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const season = getCurrentSeason();

  return (
      <html lang="ko" data-season={season}>
        <head>
          <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
          <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
          <link rel="preload" href={PRETENDARD_CSS} as="style" />
          <link rel="stylesheet" href="/style.css" />
          <noscript>
            <link rel="stylesheet" href={PRETENDARD_CSS} />
          </noscript>
        </head>
        <body>
          {children}
          <script
            async
            // 최초 페인트 이후 비동기로 Pretendard CSS를 붙여 TTFB·FCP 영향을 최소화
            dangerouslySetInnerHTML={{ __html: LOAD_PRETENDARD }}
          />
          <VercelSpeedInsights />
          <Analytics />
        </body>
      </html>
      );
}
