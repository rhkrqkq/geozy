import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MonthlyChart } from "@/components/monthly-chart";
import { PageSkeleton } from "@/components/skeleton";
import { ACCOUNT_TYPE_LABEL, formatKRW, formatRate, formatSigned, groupColor, groupOf } from "@/lib/format";
import { getAccounts, getAllBalances } from "@/lib/queries";
import { buildMonthReport, reportMonths, type MonthReport } from "@/lib/report";
import { getUserId } from "@/lib/session";

const tone = (n: number) => (n > 0 ? "text-up" : n < 0 ? "text-down" : "text-muted");
const monthLabel = (m: string) => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;
const shortDate = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8))}`;

export default function ReportPage({ searchParams }: PageProps<"/report">) {
  return (
    <Suspense fallback={<PageSkeleton blocks={["h-12", "h-28", "h-40", "h-48"]} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/report">, "searchParams">) {
  await connection();
  const userId = await getUserId();
  const [accounts, balances] = await Promise.all([
    getAccounts(userId, { includeArchived: true }),
    getAllBalances(userId),
  ]);
  const months = reportMonths(balances);
  if (months.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">월별 리포트</h1>
        <p className="rounded-2xl bg-surface py-10 text-center text-sm text-muted">
          잔액을 기록하면 달마다 자산 변화를 정리해 드려요.{" "}
          <Link href="/entry" className="font-semibold text-accent">
            입력하기 →
          </Link>
        </p>
      </div>
    );
  }

  const param = (await searchParams).month;
  const month = typeof param === "string" && months.includes(param) ? param : months.at(-1)!;
  const report = buildMonthReport(accounts, balances, month)!;
  const i = months.indexOf(month);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <MonthLink month={months[i - 1]} label="이전 달" symbol="‹" />
        <h1 className="text-lg font-bold">{monthLabel(month)} 리포트</h1>
        <MonthLink month={months[i + 1]} label="다음 달" symbol="›" />
      </div>
      <Summary report={report} />
      <MonthlyChart
        selected={month}
        points={months.slice(-12).map((m) => {
          const r = buildMonthReport(accounts, balances, m)!;
          return { month: m, change: r.change, investProfit: r.investProfit };
        })}
      />
      <Breakdown report={report} />
      <Groups report={report} />
      <Accounts report={report} />
    </div>
  );
}

function MonthLink({ month, label, symbol }: { month: string | undefined; label: string; symbol: string }) {
  const className = "flex size-10 items-center justify-center rounded-xl bg-surface text-lg";
  if (!month) return <span className={`${className} text-muted opacity-30`} aria-hidden>{symbol}</span>;
  return (
    <Link href={`/report?month=${month}`} aria-label={label} className={`${className} text-muted`}>
      {symbol}
    </Link>
  );
}

function Summary({ report: r }: { report: MonthReport }) {
  return (
    <section className="px-1">
      <p className="text-sm text-muted">순자산 변화</p>
      <p className={`tabular text-3xl font-bold ${tone(r.change)}`}>{formatSigned(r.change)}</p>
      <p className="tabular text-sm text-muted">
        {r.rate !== null && <span className={tone(r.change)}>{formatRate(r.rate)} · </span>}
        {formatKRW(r.start)} → {formatKRW(r.end)}
      </p>
      <p className="mt-1 text-xs text-muted">
        {r.isFirst
          ? `기록을 시작한 달이라 ${shortDate(r.startDate!)} 기록과 비교했어요.`
          : r.hasRecords
            ? `지난달 마지막 기록(${shortDate(r.startDate!)}) → 이번 달 마지막 기록(${shortDate(r.endDate)})`
            : "이 달에는 기록이 없어 지난 기록을 그대로 이어서 보여줘요."}
      </p>
    </section>
  );
}

function Breakdown({ report: r }: { report: MonthReport }) {
  const rows = [
    { label: "투자 수익", desc: "평가액 변화에서 새로 넣은 원금을 뺀 값", value: r.investProfit },
    { label: "저축·기타", desc: "새로 모은 돈, 쓴 돈, 대출 상환, 원금 투입 등", value: r.otherChange },
  ];
  const max = Math.max(...rows.map((row) => Math.abs(row.value)), 1);
  return (
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="mb-3 font-semibold">어디서 변했나</h2>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium">{row.label}</span>
              <span className={`tabular text-sm font-semibold ${tone(row.value)}`}>{formatSigned(row.value)}</span>
            </div>
            {/* 0을 가운데 둔 막대: 오른쪽 증가, 왼쪽 감소 */}
            <div className="my-1.5 flex h-2 overflow-hidden rounded-full bg-bg">
              <div className="flex w-1/2 justify-end">
                {row.value < 0 && (
                  <div className="h-full rounded-l-full bg-down" style={{ width: `${(-row.value / max) * 100}%` }} />
                )}
              </div>
              <div className="w-1/2">
                {row.value > 0 && (
                  <div className="h-full rounded-r-full bg-up" style={{ width: `${(row.value / max) * 100}%` }} />
                )}
              </div>
            </div>
            <p className="text-xs text-muted">{row.desc}</p>
          </li>
        ))}
      </ul>
      {r.unknownPrincipal > 0 && (
        <p className="mt-3 rounded-lg bg-bg px-3 py-2 text-xs text-muted">
          원금을 적지 않은 투자 계좌 {r.unknownPrincipal}개의 변동은 저축·기타에 들어가 있어요.
        </p>
      )}
    </section>
  );
}

function Groups({ report: r }: { report: MonthReport }) {
  return (
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="mb-2 font-semibold">유형별 변동</h2>
      <ul className="divide-y divide-border">
        {r.groups.map((g) => (
          <li key={g.group} className="flex items-center gap-3 py-2.5">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: groupColor(g.group) }} />
            <div className="min-w-0 flex-1">
              <p className="text-sm">{g.label}</p>
              <p className="tabular text-xs text-muted">
                {formatKRW(g.start)} → {formatKRW(g.end)}
              </p>
            </div>
            <span className={`tabular text-sm font-medium ${tone(g.change)}`}>{formatSigned(g.change)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Accounts({ report: r }: { report: MonthReport }) {
  if (r.accounts.length === 0) return null;
  return (
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="mb-2 font-semibold">계좌별 변동</h2>
      <ul className="divide-y divide-border">
        {r.accounts.map((c) => (
          <li key={c.account.id} className="flex items-center gap-3 py-2.5">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: groupColor(groupOf(c.account.type)) }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{c.account.name}</p>
              <p className="text-xs text-muted">
                {ACCOUNT_TYPE_LABEL[c.account.type]}
                {c.profit !== null && (
                  <>
                    {" · 투자 수익 "}
                    <span className={tone(c.profit)}>{formatSigned(c.profit)}</span>
                  </>
                )}
              </p>
            </div>
            <span className={`tabular text-sm font-medium ${tone(c.change)}`}>{formatSigned(c.change)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
