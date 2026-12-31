import Link from "next/link";
import { formatCompact, formatKRW, formatRate, formatSigned, groupColor, hasPrincipal } from "@/lib/format";
import { investmentReturns, type Holding } from "@/lib/portfolio";

const tone = (n: number) => (n > 0 ? "text-up" : n < 0 ? "text-down" : "text-muted");

export function InvestmentSummary({ holdings }: { holdings: Holding[] }) {
  const investments = holdings.filter((h) => hasPrincipal(h.type));
  if (investments.length === 0) return null;
  const { items, value, principal, profit, rate } = investmentReturns(investments);

  return (
    <section className="rounded-2xl bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-semibold">투자 수익</h2>
        {items.length > 0 && <span className={`tabular text-sm font-semibold ${tone(profit)}`}>{formatRate(rate)}</span>}
      </div>

      {items.length === 0 ? (
        <p className="py-2 text-sm text-muted">
          잔액 입력에서 투자 계좌의 원금을 적으면 수익률을 볼 수 있어요.{" "}
          <Link href="/entry" className="font-semibold text-accent">
            입력하기 →
          </Link>
        </p>
      ) : (
        <>
          <dl className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-bg p-3 text-center">
            <div>
              <dt className="text-xs text-muted">평가액</dt>
              <dd className="tabular text-sm font-semibold">{formatCompact(value)}원</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">원금</dt>
              <dd className="tabular text-sm font-semibold">{formatCompact(principal)}원</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">수익금</dt>
              <dd className={`tabular text-sm font-semibold ${tone(profit)}`}>
                {profit > 0 ? "+" : ""}
                {formatCompact(profit)}원
              </dd>
            </div>
          </dl>
          <ul className="divide-y divide-border">
            {items
              .toSorted((a, b) => b.rate - a.rate)
              .map(({ holding: h, principal: p, profit: gain, rate: r }) => (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ background: groupColor("invest") }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{h.name}</p>
                    <p className="tabular text-xs text-muted">원금 {formatKRW(p)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`tabular text-sm font-medium ${tone(gain)}`}>{formatRate(r)}</p>
                    <p className={`tabular text-xs ${tone(gain)}`}>{formatSigned(gain)}</p>
                  </div>
                </li>
              ))}
          </ul>
          {items.length < investments.length && (
            <p className="mt-2 text-xs text-muted">원금을 적지 않은 투자 계좌 {investments.length - items.length}개는 빠져 있어요.</p>
          )}
        </>
      )}
    </section>
  );
}
