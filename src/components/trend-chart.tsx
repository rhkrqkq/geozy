"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TrendPoint } from "@/lib/portfolio";
import { formatCompact, formatKRW, formatSigned } from "@/lib/format";

const RANGES = [
  { key: "1M", label: "1개월", months: 1 },
  { key: "3M", label: "3개월", months: 3 },
  { key: "6M", label: "6개월", months: 6 },
  { key: "1Y", label: "1년", months: 12 },
  { key: "ALL", label: "전체", months: null },
] as const;

type RangeKey = (typeof RANGES)[number]["key"];

function cutoff(lastDate: string, months: number): string {
  const d = new Date(`${lastDate}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
}

const shortDate = (date: string) => `${Number(date.slice(5, 7))}.${Number(date.slice(8))}`;

export function TrendChart({ points }: { points: TrendPoint[] }) {
  const [range, setRange] = useState<RangeKey>("3M");

  const data = useMemo(() => {
    const months = RANGES.find((r) => r.key === range)!.months;
    if (months === null || points.length === 0) return points;
    const from = cutoff(points.at(-1)!.date, months);
    return points.filter((p) => p.date >= from);
  }, [points, range]);

  const change = data.length > 1 ? data.at(-1)!.total - data[0].total : 0;
  const rate = data.length > 1 && data[0].total !== 0 ? (change / data[0].total) * 100 : 0;

  return (
    <section className="rounded-2xl bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">총자산 추이</h2>
        {data.length > 1 && (
          <p className={`tabular text-sm ${change > 0 ? "text-up" : change < 0 ? "text-down" : "text-muted"}`}>
            기간 {formatSigned(change)} ({rate > 0 ? "+" : ""}
            {rate.toFixed(1)}%)
          </p>
        )}
      </div>

      <div className="mb-3 flex gap-1" role="group" aria-label="기간">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            aria-pressed={range === r.key}
            className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
              range === r.key ? "bg-accent text-white" : "bg-bg text-muted"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {data.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">잔액을 입력하면 추이가 표시돼요.</p>
      ) : (
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={formatCompact}
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={48}
                domain={["auto", "auto"]}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as TrendPoint | undefined;
                  if (!active || !p) return null;
                  return (
                    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-sm">
                      <p className="text-muted">{p.date}</p>
                      <p className="tabular font-semibold">{formatKRW(p.total)}</p>
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--accent)"
                strokeWidth={2}
                dot={data.length === 1 ? { r: 4, fill: "var(--accent)" } : false}
                activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
