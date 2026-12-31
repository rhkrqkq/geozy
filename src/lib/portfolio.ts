import type { Account, AccountType, Balance } from "@/db/schema";
import { ASSET_GROUPS, type AssetGroup } from "@/lib/format";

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

export type GroupSum = {
  group: AssetGroup;
  label: string;
  amount: number;
  types: { type: AccountType; amount: number }[];
};

// ASSET_GROUPS 순서대로, 보유 계좌가 있는 그룹만
export function sumByGroup(holdings: Holding[]): GroupSum[] {
  return ASSET_GROUPS.flatMap((g) => {
    const types = g.types.flatMap((type) => {
      const own = holdings.filter((h) => h.type === type);
      return own.length ? [{ type, amount: own.reduce((s, h) => s + h.amount, 0) }] : [];
    });
    if (types.length === 0) return [];
    return [{ group: g.key, label: g.label, amount: types.reduce((s, t) => s + t.amount, 0), types }];
  });
}
