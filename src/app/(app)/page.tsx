import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { PortfolioChart } from "@/components/portfolio-chart";
import { CHART_VIEW_COOKIE, parseChartView } from "@/lib/chart-view";
import { ACCOUNT_TYPE_LABEL, formatKRW, formatSigned, groupColor, groupOf } from "@/lib/format";
import { buildTrend, currentHoldings, sumByGroup } from "@/lib/portfolio";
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
  const [accounts, balances, cookieStore] = await Promise.all([
    getAccounts(userId, { includeArchived: true }),
    getAllBalances(userId),
    cookies(),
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
  const groups = sumByGroup(holdings);
  // 부채(음수)는 비중 계산에서 제외
  const assets = groups.filter((g) => g.amount > 0);
  const assetTotal = assets.reduce((s, g) => s + g.amount, 0);
  const debtTotal = holdings.reduce((s, h) => s + Math.min(h.amount, 0), 0);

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

      <PortfolioChart
        initialView={parseChartView(cookieStore.get(CHART_VIEW_COOKIE)?.value)}
        points={trend}
        groups={groups}
      />

      <section className="rounded-2xl bg-surface p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">유형별 금액</h2>
          {debtTotal < 0 && (
            <p className="tabular text-xs text-muted">
              자산 {formatKRW(assetTotal)} · 부채 {formatKRW(-debtTotal)}
            </p>
          )}
        </div>
        {/* 2px 간격을 둔 100% 막대 */}
        <div className="mb-4 flex h-3 gap-0.5 overflow-hidden rounded-full">
          {assets.map((g) => (
            <div
              key={g.group}
              style={{ width: `${(g.amount / assetTotal) * 100}%`, background: groupColor(g.group) }}
              title={`${g.label} ${formatKRW(g.amount)}`}
            />
          ))}
        </div>
        <ul className="space-y-3 text-sm">
          {groups.map((g) => (
            <li key={g.group}>
              <div className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ background: groupColor(g.group) }} />
                <span className="font-medium">{g.label}</span>
                <span className="tabular ml-auto">{formatKRW(g.amount)}</span>
                <span className="tabular w-12 text-right text-muted">
                  {g.amount > 0 && assetTotal > 0 ? `${((g.amount / assetTotal) * 100).toFixed(1)}%` : ""}
                </span>
              </div>
              {g.types.length > 1 && (
                <ul className="mt-1 space-y-0.5 pl-4.5 text-xs text-muted">
                  {g.types.map((t) => (
                    <li key={t.type} className="flex">
                      <span>{ACCOUNT_TYPE_LABEL[t.type]}</span>
                      <span className="tabular mr-14 ml-auto">{formatKRW(t.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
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
                <span className="size-2.5 shrink-0 rounded-sm" style={{ background: groupColor(groupOf(h.type)) }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{h.name}</p>
                  <p className="text-xs text-muted">
                    {ACCOUNT_TYPE_LABEL[h.type]}
                    {h.date !== latest.date && ` · ${h.date} 기록`}
                  </p>
                </div>
                <span className="tabular text-sm font-medium">{formatKRW(h.amount)}</span>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
