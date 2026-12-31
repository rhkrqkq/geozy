import type { Account, Balance } from "@/db/schema";
import { ASSET_GROUPS, groupOf, hasPrincipal, type AssetGroup } from "./format";

// 계좌별로 어떤 날짜 기준 마지막 잔액·원금 (원금은 마지막으로 적은 값을 이어받음)
type Position = { amount: number; principal: number | null };
type Snapshot = Map<number, Position>;

function snapshotAt(balances: Balance[], date: string | null): Snapshot {
  const snap: Snapshot = new Map();
  if (date === null) return snap;
  for (const b of balances) {
    if (b.date > date) break; // balances는 날짜 오름차순
    const prev = snap.get(b.accountId);
    snap.set(b.accountId, { amount: b.amount, principal: b.principal ?? prev?.principal ?? null });
  }
  return snap;
}

const sum = (snap: Snapshot) => [...snap.values()].reduce((s, p) => s + p.amount, 0);

export type AccountChange = {
  account: Account;
  start: number;
  end: number;
  change: number;
  profit: number | null; // 투자 수익 (원금을 알 때만)
};

export type GroupChange = { group: AssetGroup; label: string; start: number; end: number; change: number };

export type MonthReport = {
  month: string; // YYYY-MM
  startDate: string | null; // 비교 기준일. 첫 달이면 그 달 첫 기록일
  endDate: string; // 이 달 마지막 기록일 (기록이 없으면 이전 기록일)
  hasRecords: boolean;
  isFirst: boolean;
  start: number;
  end: number;
  change: number;
  rate: number | null;
  investProfit: number; // 원금을 아는 투자 계좌의 (평가액 변화 − 원금 변화)
  otherChange: number; // 나머지: 새로 넣은 돈, 지출, 대출 상환 등
  unknownPrincipal: number; // 원금을 몰라 투자 수익에서 빠진 투자 계좌 수
  groups: GroupChange[];
  accounts: AccountChange[];
};

const monthEnd = (month: string) => `${month}-31`; // 문자열 비교용
function prevMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
function nextMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

// 첫 기록이 있는 달부터 마지막 기록이 있는 달까지, 오래된 순
export function reportMonths(balances: Balance[]): string[] {
  if (balances.length === 0) return [];
  const last = balances.at(-1)!.date.slice(0, 7);
  const months: string[] = [];
  for (let m = balances[0].date.slice(0, 7); m <= last; m = nextMonth(m)) months.push(m);
  return months;
}

export function buildMonthReport(accounts: Account[], balances: Balance[], month: string): MonthReport | null {
  const inMonth = balances.filter((b) => b.date.startsWith(month));
  const before = balances.filter((b) => b.date <= monthEnd(prevMonth(month)));
  const upToEnd = balances.filter((b) => b.date <= monthEnd(month));
  if (upToEnd.length === 0) return null;

  const isFirst = before.length === 0;
  // 첫 달은 비교할 지난달이 없어 그 달 첫 기록일을 기준으로 삼음
  const startDate = isFirst ? inMonth[0].date : before.at(-1)!.date;
  const endDate = upToEnd.at(-1)!.date;
  const startSnap = snapshotAt(balances, startDate);
  const endSnap = snapshotAt(balances, endDate);

  const byId = new Map(accounts.map((a) => [a.id, a]));
  const ids = new Set([...startSnap.keys(), ...endSnap.keys()]);
  let investProfit = 0;
  let unknownPrincipal = 0;
  const accountChanges: AccountChange[] = [];
  for (const id of ids) {
    const account = byId.get(id);
    if (!account) continue;
    const s = startSnap.get(id);
    const e = endSnap.get(id);
    const start = s?.amount ?? 0;
    const end = e?.amount ?? 0;
    let profit: number | null = null;
    if (hasPrincipal(account.type) && (end !== start || s?.principal !== e?.principal)) {
      // 이 달에 새로 생긴 계좌는 시작 원금·평가액을 0으로 봄
      const sp = s ? s.principal : 0;
      const ep = e ? e.principal : 0;
      if (sp !== null && ep !== null) {
        profit = end - start - (ep - sp);
        investProfit += profit;
      } else {
        unknownPrincipal++;
      }
    }
    accountChanges.push({ account, start, end, change: end - start, profit });
  }

  const groups = ASSET_GROUPS.flatMap((g) => {
    const own = accountChanges.filter((c) => groupOf(c.account.type) === g.key);
    if (own.length === 0) return [];
    const start = own.reduce((t, c) => t + c.start, 0);
    const end = own.reduce((t, c) => t + c.end, 0);
    return [{ group: g.key, label: g.label, start, end, change: end - start }];
  });

  const start = sum(startSnap);
  const end = sum(endSnap);
  return {
    month,
    startDate,
    endDate,
    hasRecords: inMonth.length > 0,
    isFirst,
    start,
    end,
    change: end - start,
    rate: start !== 0 ? (end - start) / Math.abs(start) : null,
    investProfit,
    otherChange: end - start - investProfit,
    unknownPrincipal,
    groups,
    accounts: accountChanges.filter((c) => c.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)),
  };
}
