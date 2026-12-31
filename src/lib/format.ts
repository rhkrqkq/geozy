import type { AccountType } from "@/db/schema";

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  cash: "입출금",
  parking: "파킹통장·CMA",
  savings: "예·적금",
  invest: "주식·ETF",
  fund: "펀드",
  crypto: "가상자산",
  deposit: "전월세 보증금",
  other: "기타 자산",
  loan: "대출",
};

// 차트 색은 그룹 단위(4색 + 부채). 유형마다 색을 주면 구분이 안 될 만큼 많아짐
export const ASSET_GROUPS = [
  { key: "cash", label: "현금성", types: ["cash", "parking"] },
  { key: "savings", label: "예·적금", types: ["savings"] },
  { key: "invest", label: "투자", types: ["invest", "fund", "crypto"] },
  { key: "other", label: "기타", types: ["deposit", "other"] },
  { key: "debt", label: "부채", types: ["loan"] },
] as const satisfies readonly { key: string; label: string; types: readonly AccountType[] }[];

export type AssetGroup = (typeof ASSET_GROUPS)[number]["key"];

export function groupOf(type: AccountType): AssetGroup {
  return ASSET_GROUPS.find((g) => (g.types as readonly AccountType[]).includes(type))!.key;
}

export const groupColor = (group: AssetGroup) => `var(--group-${group})`;

// 원금을 함께 기록해 수익률을 보는 유형
export const hasPrincipal = (type: AccountType) => groupOf(type) === "invest";

// 0.1234 → +12.34%
export function formatRate(ratio: number): string {
  const pct = ratio * 100;
  return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct).toFixed(2)}%`;
}

// 부채 유형은 양수로 입력받고 음수로 저장
export const isDebt = (type: AccountType) => type === "loan";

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
  // 10억 미만은 소수 둘째 자리까지: 1.35억과 1.4억이 같은 눈금으로 보이지 않게
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(abs >= 1e9 ? 1 : 2).replace(/\.?0+$/, "")}억`;
  if (abs >= 1e4) return `${sign}${krw.format(Math.round(abs / 1e4))}만`;
  return `${sign}${krw.format(abs)}`;
}

// 로컬(한국) 기준 오늘 날짜 YYYY-MM-DD
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}
