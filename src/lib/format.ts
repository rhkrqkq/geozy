import type { AccountType } from "@/db/schema";

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  cash: "입출금",
  savings: "예·적금",
  invest: "증권·투자",
  other: "기타",
};

const krw = new Intl.NumberFormat("ko-KR");

export function formatKRW(value: number): string {
  return `${krw.format(Math.round(value))}원`;
}

export function formatSigned(value: number): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatKRW(Math.abs(value))}`;
}

// 차트 축 등 좁은 곳용: 1.2억, 3,450만
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(abs >= 1e9 ? 0 : 1).replace(/\.0$/, "")}억`;
  if (abs >= 1e4) return `${sign}${krw.format(Math.round(abs / 1e4))}만`;
  return `${sign}${krw.format(abs)}`;
}

// 로컬(한국) 기준 오늘 날짜 YYYY-MM-DD
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}
