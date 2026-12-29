import type { Account, AccountType, Balance } from "@/db/schema";

export type TrendPoint = { date: string; total: number };

// 기록이 있는 모든 날짜마다, 계좌별로 그 날짜까지의 마지막 잔액을 이어서 합산
export function buildTrend(balances: Balance[]): TrendPoint[] {
  const byDate = new Map<string, Balance[]>();
  for (const b of balances) {
    const list = byDate.get(b.date) ?? [];
    list.push(b);
    byDate.set(b.date, list);
  }

  const latest = new Map<number, number>();
  const points: TrendPoint[] = [];
  for (const date of [...byDate.keys()].sort()) {
    for (const b of byDate.get(date)!) latest.set(b.accountId, b.amount);
    let total = 0;
    for (const v of latest.values()) total += v;
    points.push({ date, total });
  }
  return points;
}

export type Holding = Account & { amount: number; date: string };

// 계좌별 가장 최근 잔액
export function currentHoldings(accounts: Account[], balances: Balance[]): Holding[] {
  const last = new Map<number, Balance>();
  for (const b of balances) {
    const prev = last.get(b.accountId);
    if (!prev || b.date > prev.date) last.set(b.accountId, b);
  }
  return accounts.flatMap((a) => {
    const b = last.get(a.id);
    return b && b.amount !== 0 ? [{ ...a, amount: b.amount, date: b.date }] : [];
  });
}

export function sumByType(holdings: Holding[]): { type: AccountType; amount: number }[] {
  const sums = new Map<AccountType, number>();
  for (const h of holdings) sums.set(h.type, (sums.get(h.type) ?? 0) + h.amount);
  return [...sums].map(([type, amount]) => ({ type, amount }));
}
