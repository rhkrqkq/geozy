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

// principal: 투자 계좌의 가장 최근 원금 (기록한 적 없으면 null)
export type Holding = Account & { amount: number; date: string; principal: number | null };

// 계좌별 가장 최근 잔액
export function currentHoldings(accounts: Account[], balances: Balance[]): Holding[] {
  const last = new Map<number, Balance>();
  const principal = new Map<number, { date: string; value: number }>();
  for (const b of balances) {
    const prev = last.get(b.accountId);
    if (!prev || b.date > prev.date) last.set(b.accountId, b);
    const p = principal.get(b.accountId);
    if (b.principal !== null && (!p || b.date > p.date)) principal.set(b.accountId, { date: b.date, value: b.principal });
  }
  return accounts.flatMap((a) => {
    const b = last.get(a.id);
    return b && b.amount !== 0
      ? [{ ...a, amount: b.amount, date: b.date, principal: principal.get(a.id)?.value ?? null }]
      : [];
  });
}

export type Investment = { holding: Holding; principal: number; profit: number; rate: number };

// 원금을 기록한 투자 계좌의 수익금·수익률
export function investmentReturns(holdings: Holding[]) {
  const items: Investment[] = holdings.flatMap((h) =>
    h.principal ? [{ holding: h, principal: h.principal, profit: h.amount - h.principal, rate: (h.amount - h.principal) / h.principal }] : [],
  );
  const value = items.reduce((s, i) => s + i.holding.amount, 0);
  const principal = items.reduce((s, i) => s + i.principal, 0);
  return { items, value, principal, profit: value - principal, rate: principal ? (value - principal) / principal : 0 };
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
