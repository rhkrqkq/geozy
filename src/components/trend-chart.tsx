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

// 값이 하나뿐이거나 변화가 거의 없으면 축 눈금이 모두 같은 값(예: 1,300만)으로 찍히므로
// 범위를 벌리고 1·2·5 단위의 고른 눈금을 직접 계산
function niceTicks(points: TrendPoint[]): number[] {
  const totals = points.map((p) => p.total);
  let min = Math.min(...totals);
  let max = Math.max(...totals);
  const pad = Math.max((max - min) * 0.1, Math.abs(max) * 0.02, 10_000);
  min -= pad;
  max += pad;
  const raw = (max - min) / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const ticks: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= Math.ceil(max / step) * step + step / 2; v += step) ticks.push(v);
  return ticks;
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

  const ticks = useMemo(() => (data.length ? niceTicks(data) : [0, 1]), [data]);
  const change = data.length > 1 ? data.at(-1)!.total - data[0].total : 0;
  // 시작값이 음수(부채가 더 큼)여도 증감 방향과 부호가 같도록 절댓값으로 나눔
  const rate = data.length > 1 && data[0].total !== 0 ? (change / Math.abs(data[0].total)) * 100 : 0;

  return (
    <div>
      <p
        className={`tabular mb-3 min-h-5 text-sm ${change > 0 ? "text-up" : change < 0 ? "text-down" : "text-muted"}`}
      >
        {data.length > 1 ? (
          <>
            기간 {formatSigned(change)} ({rate > 0 ? "+" : ""}
            {rate.toFixed(1)}%)
          </>
        ) : (
          data.length === 1 && "기록이 하루 더 쌓이면 추이 선이 그려져요."
        )}
      </p>

      <div className="mb-3 flex gap-1" role="group" aria-label="기간">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            aria-pressed={range === r.key}
            className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
              range === r.key ? "bg-accent text-on-accent" : "bg-bg text-muted"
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
                width={56}
                ticks={ticks}
                domain={[ticks[0], ticks.at(-1)!]}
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
    </div>
  );
}
