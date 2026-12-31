// 대시보드 그래프 종류. 서버가 쿠키를 읽어 첫 화면부터 고른 그래프로 그림
export const CHART_VIEW_COOKIE = "geozy_chart";
export type ChartView = "line" | "pie";

export const parseChartView = (value: string | undefined): ChartView => (value === "pie" ? "pie" : "line");

// 브라우저에서만 호출
export function rememberChartView(view: ChartView) {
  document.cookie = `${CHART_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}
