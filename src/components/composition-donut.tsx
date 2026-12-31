"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { GroupSum } from "@/lib/portfolio";
import { formatCompact, formatKRW, groupColor } from "@/lib/format";

export function CompositionDonut({ groups }: { groups: GroupSum[] }) {
  // 부채(음수)는 원형에 그릴 수 없어 제외
  const data = groups
    .filter((g) => g.amount > 0)
    .map((g) => ({ name: g.label, value: g.amount, fill: groupColor(g.group) }));
  const total = data.reduce((s, d) => s + d.value, 0);

  if (data.length === 0) {
    return <p className="py-16 text-center text-sm text-muted">잔액을 입력하면 구성이 표시돼요.</p>;
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative size-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              paddingAngle={data.length > 1 ? 1 : 0}
              cornerRadius={4}
              stroke="var(--surface)"
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Tooltip
              content={({ active, payload }) => {
                const p = payload?.[0];
                if (!active || !p) return null;
                const value = Number(p.value);
                return (
                  <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-sm">
                    <p className="text-muted">{p.name}</p>
                    <p className="tabular font-semibold">
                      {formatKRW(value)} · {((value / total) * 100).toFixed(1)}%
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-muted">자산</span>
          <span className="tabular text-lg font-bold">{formatCompact(total)}</span>
        </div>
      </div>

      <ul className="w-full space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: d.fill }} />
            <span>{d.name}</span>
            <span className="tabular ml-auto font-medium">{((d.value / total) * 100).toFixed(1)}%</span>
            <span className="tabular w-16 text-right text-muted">{formatCompact(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
