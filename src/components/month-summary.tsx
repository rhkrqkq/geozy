import Link from "next/link";
import { formatCompact, formatSigned } from "@/lib/format";
import type { MonthReport } from "@/lib/report";

const tone = (n: number) => (n > 0 ? "text-up" : n < 0 ? "text-down" : "text-muted");
const signed = (n: number) => `${n > 0 ? "+" : ""}${formatCompact(n)}`;

// 가장 최근 달의 변화 요약. 자세한 내용은 리포트로
export function MonthSummary({ report: r }: { report: MonthReport }) {
  return (
    <Link href={`/report?month=${r.month}`} className="block rounded-2xl bg-surface p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="font-semibold">{Number(r.month.slice(5))}월 변화</h2>
        <span className="text-sm text-accent">리포트 →</span>
      </div>
      <p className={`tabular text-xl font-bold ${tone(r.change)}`}>{formatSigned(r.change)}</p>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-bg px-3 py-2">
          <dt className="text-xs text-muted">투자 수익</dt>
          <dd className={`tabular font-semibold ${tone(r.investProfit)}`}>{signed(r.investProfit)}원</dd>
        </div>
        <div className="rounded-xl bg-bg px-3 py-2">
          <dt className="text-xs text-muted">저축·기타</dt>
          <dd className={`tabular font-semibold ${tone(r.otherChange)}`}>{signed(r.otherChange)}원</dd>
        </div>
      </dl>
    </Link>
  );
}
