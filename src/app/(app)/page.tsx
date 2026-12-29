import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { TrendChart } from "@/components/trend-chart";
import { ACCOUNT_TYPES } from "@/db/schema";
import { ACCOUNT_TYPE_LABEL, formatKRW, formatSigned } from "@/lib/format";
import { buildTrend, currentHoldings, sumByType } from "@/lib/portfolio";
import { getAccounts, getAllBalances } from "@/lib/queries";
import { getUserId } from "@/lib/session";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await connection();
  const userId = await getUserId();
  const [accounts, balances] = await Promise.all([
    getAccounts(userId, { includeArchived: true }),
    getAllBalances(userId),
  ]);

  if (balances.length === 0) {
    return (
      <div className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">
        <p className="mb-3">아직 기록이 없어요.</p>
        <Link href={accounts.length ? "/entry" : "/accounts"} className="font-semibold text-accent">
          {accounts.length ? "오늘 잔액 입력하기 →" : "계좌 추가하기 →"}
        </Link>
      </div>
    );
  }

  const trend = buildTrend(balances);
  const latest = trend.at(-1)!;
  const prev = trend.at(-2);
  const diff = prev ? latest.total - prev.total : null;

  const holdings = currentHoldings(accounts, balances);
  const byType = sumByType(holdings);
  const positiveTotal = byType.reduce((s, t) => s + Math.max(t.amount, 0), 0);

  return (
    <div className="space-y-4">
      <section className="px-1">
        <p className="text-sm text-muted">총자산 · {latest.date} 기준</p>
        <p className="tabular text-3xl font-bold">{formatKRW(latest.total)}</p>
        {diff !== null && (
          <p className={`tabular text-sm ${diff > 0 ? "text-up" : diff < 0 ? "text-down" : "text-muted"}`}>
            {formatSigned(diff)} <span className="text-muted">({prev!.date} 대비)</span>
          </p>
        )}
      </section>

      <TrendChart points={trend} />

      <section className="rounded-2xl bg-surface p-4">
        <h2 className="mb-3 font-semibold">유형별 비중</h2>
        {/* 2px 간격을 둔 100% 막대 */}
        <div className="mb-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
          {ACCOUNT_TYPES.map((type) => {
            const amount = byType.find((t) => t.type === type)?.amount ?? 0;
            if (amount <= 0) return null;
            return (
              <div
                key={type}
                style={{ width: `${(amount / positiveTotal) * 100}%`, background: `var(--type-${type})` }}
                title={`${ACCOUNT_TYPE_LABEL[type]} ${formatKRW(amount)}`}
              />
            );
          })}
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {ACCOUNT_TYPES.map((type) => {
            const amount = byType.find((t) => t.type === type)?.amount;
            if (amount === undefined) return null;
            return (
              <li key={type} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ background: `var(--type-${type})` }} />
                <span className="text-muted">{ACCOUNT_TYPE_LABEL[type]}</span>
                <span className="tabular ml-auto">
                  {positiveTotal > 0 ? `${((Math.max(amount, 0) / positiveTotal) * 100).toFixed(1)}%` : "-"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl bg-surface p-4">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="font-semibold">계좌별 잔액</h2>
          <Link href="/entry" className="text-sm text-accent">
            입력 →
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {holdings
            .toSorted((a, b) => b.amount - a.amount)
            .map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-2.5">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ background: `var(--type-${h.type})` }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{h.name}</p>
                  {h.date !== latest.date && <p className="text-xs text-muted">{h.date} 기록</p>}
                </div>
                <span className="tabular text-sm font-medium">{formatKRW(h.amount)}</span>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
