"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Rectangle, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatSigned } from "@/lib/format";

export type MonthlyPoint = { month: string; change: number; investProfit: number };

const label = (m: string) => `${Number(m.slice(5))}월`;

// 최근 달들의 순자산 변화. 증가는 빨강, 감소는 파랑(국내 관례), 고른 달은 진하게
export function MonthlyChart({ points, selected }: { points: MonthlyPoint[]; selected: string }) {
  const router = useRouter();
  if (points.length < 2) return null;
  const go = (month: string) => router.push(`/report?month=${month}`);

  return (
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="mb-1 font-semibold">월별 순자산 변화</h2>
      <p className="mb-3 text-xs text-muted">막대를 누르면 그 달 리포트로 이동해요.</p>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="month"
              tickFormatter={label}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval={0}
            />
            <YAxis
              tickFormatter={formatCompact}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={52}
              tickCount={4}
            />
            <ReferenceLine y={0} stroke="var(--muted)" strokeOpacity={0.5} />
            <Tooltip
              cursor={{ fill: "var(--bg)" }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as MonthlyPoint | undefined;
                if (!active || !p) return null;
                return (
                  <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-sm">
                    <p className="text-muted">
                      {p.month.slice(0, 4)}년 {label(p.month)}
                    </p>
                    <p className="tabular font-semibold">{formatSigned(p.change)}</p>
                    <p className="tabular text-muted">투자 수익 {formatSigned(p.investProfit)}</p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="change"
              maxBarSize={36}
              isAnimationActive={false}
              onClick={(d) => go((d.payload as MonthlyPoint).month)}
              className="cursor-pointer"
              shape={(props: React.ComponentProps<typeof Rectangle> & { payload?: MonthlyPoint }) => {
                const p = props.payload!;
                const up = p.change >= 0;
                return (
                  <Rectangle
                    {...props}
                    fill={up ? "var(--up)" : "var(--down)"}
                    fillOpacity={p.month === selected ? 1 : 0.35}
                    radius={up ? [4, 4, 0, 0] : [0, 0, 4, 4]}
                  />
                );
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
