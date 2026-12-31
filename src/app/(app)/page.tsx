import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { GoalCard } from "@/components/goal-card";
import { InvestmentSummary } from "@/components/investment-summary";
import { MonthSummary } from "@/components/month-summary";
import { PortfolioChart } from "@/components/portfolio-chart";
import { CHART_VIEW_COOKIE, parseChartView } from "@/lib/chart-view";
import { ACCOUNT_TYPE_LABEL, formatKRW, formatRate, formatSigned, groupColor, groupOf, today } from "@/lib/format";
import { buildTrend, currentHoldings, sumByGroup } from "@/lib/portfolio";
import { forecastGoal } from "@/lib/goal";
import { getAccounts, getAllBalances, getGoal } from "@/lib/queries";
import { buildMonthReport } from "@/lib/report";
import { getUserId } from "@/lib/session";
import { PageSkeleton } from "@/components/skeleton";

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={["h-20", "h-80", "h-48", "h-64"]} />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await connection();
  const userId = await getUserId();
  const [accounts, balances, goal, cookieStore] = await Promise.all([
    getAccounts(userId, { includeArchived: true }),
    getAllBalances(userId),
    getGoal(userId),
    cookies(),
  ]);

  if (balances.length === 0) {
    const hasAccounts = accounts.length > 0;
    const steps = [
      { done: hasAccounts, title: "계좌 추가", desc: "입출금, 주식, 대출 등 관리할 계좌를 등록해요.", href: "/accounts" },
      { done: false, title: "잔액 입력", desc: "오늘 기준 계좌별 잔액을 기록해요.", href: "/entry" },
      { done: false, title: "추이 확인", desc: "기록이 쌓이면 자산 변화가 그래프로 보여요.", href: null },
    ];
    return (
      <section className="rounded-2xl bg-surface p-5">
        <h1 className="mb-1 text-lg font-bold">시작해 볼까요?</h1>
        <p className="mb-4 text-sm text-muted">세 단계면 내 자산 흐름을 한눈에 볼 수 있어요.</p>
        <ol className="space-y-3">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step.done ? "bg-accent text-on-accent" : "bg-bg text-muted"
                }`}
              >
                {step.done ? "✓" : i + 1}
              </span>
              <div>
                <p className={`text-sm font-semibold ${step.done ? "text-muted line-through" : ""}`}>{step.title}</p>
                <p className="text-xs text-muted">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link
          href={hasAccounts ? "/entry" : "/accounts"}
          className="mt-5 block rounded-xl bg-accent py-3 text-center font-semibold text-on-accent"
        >
          {hasAccounts ? "오늘 잔액 입력하기" : "첫 계좌 추가하기"}
        </Link>
      </section>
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
  const todayDate = today();

  return (
    <div className="space-y-4">
      {latest.date < todayDate && (
        <Link
          href="/entry"
          className="flex items-center justify-between rounded-2xl bg-accent/10 px-4 py-3 text-sm"
        >
          <span>
            <span className="font-semibold text-accent">오늘 잔액을 아직 기록하지 않았어요</span>
            <span className="block text-xs text-muted">마지막 기록 {latest.date}</span>
          </span>
          <span className="font-semibold text-accent">입력 →</span>
        </Link>
      )}

      <section className="px-1">
        <p className="text-sm text-muted">
          {debtTotal < 0 ? "순자산" : "총자산"} · {latest.date} 기준
        </p>
        <p className="tabular text-3xl font-bold">{formatKRW(latest.total)}</p>
        {diff !== null && (
          <p className={`tabular text-sm ${diff > 0 ? "text-up" : diff < 0 ? "text-down" : "text-muted"}`}>
            {formatSigned(diff)} <span className="text-muted">({prev!.date} 대비)</span>
          </p>
        )}
      </section>

      <GoalCard goal={goal} current={latest.total} forecast={goal ? forecastGoal(trend, goal) : null} />

      <MonthSummary report={buildMonthReport(accounts, balances, latest.date.slice(0, 7))!} />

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

      <InvestmentSummary holdings={holdings} />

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
                <div className="text-right">
                  <p className="tabular text-sm font-medium">{formatKRW(h.amount)}</p>
                  {h.principal ? (
                    <p className={`tabular text-xs ${h.amount >= h.principal ? "text-up" : "text-down"}`}>
                      {formatRate((h.amount - h.principal) / h.principal)}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
