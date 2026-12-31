import type { TrendPoint } from "./portfolio";

const DAY = 86_400_000;
const BASIS_DAYS = 180; // 최근 6개월 추세로 예측
const MIN_SPAN_DAYS = 14; // 이보다 짧은 기록으로는 추세를 믿기 어려움

export type GoalForecast =
  | { status: "achieved" }
  | { status: "insufficient"; spanDays: number }
  | { status: "declining"; perMonth: number }
  | { status: "on-track"; perMonth: number; months: number; eta: string; basisDays: number };

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);

// 최근 기록의 선형 회귀 기울기로 목표까지 남은 기간을 추정
export function forecastGoal(points: TrendPoint[], goal: number): GoalForecast {
  const latest = points.at(-1);
  if (!latest) return { status: "insufficient", spanDays: 0 };
  if (latest.total >= goal) return { status: "achieved" };

  const end = toTime(latest.date);
  const basis = points.filter((p) => end - toTime(p.date) <= BASIS_DAYS * DAY);
  const spanDays = (end - toTime(basis[0].date)) / DAY;
  if (basis.length < 2 || spanDays < MIN_SPAN_DAYS) return { status: "insufficient", spanDays };

  const xs = basis.map((p) => (toTime(p.date) - end) / DAY);
  const ys = basis.map((p) => p.total);
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length;
  const my = ys.reduce((s, y) => s + y, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const perDay = num / den;
  const perMonth = perDay * 30.44;
  if (perDay <= 0) return { status: "declining", perMonth };

  const days = (goal - latest.total) / perDay;
  const eta = new Date(end + days * DAY).toISOString().slice(0, 7);
  return { status: "on-track", perMonth, months: days / 30.44, eta, basisDays: Math.round(spanDays) };
}

// 15.2 → "1년 3개월", 0.4 → "1개월 이내"
export function formatMonths(months: number): string {
  if (months < 1) return "1개월 이내";
  const total = Math.round(months);
  if (total >= 600) return "50년 이상";
  const y = Math.floor(total / 12);
  const m = total % 12;
  return [y && `${y}년`, m && `${m}개월`].filter(Boolean).join(" ");
}
