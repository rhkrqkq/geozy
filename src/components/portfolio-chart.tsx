"use client";

import { useState } from "react";
import { rememberChartView, type ChartView } from "@/lib/chart-view";
import type { GroupSum, TrendPoint } from "@/lib/portfolio";
import { CompositionDonut } from "./composition-donut";
import { TrendChart } from "./trend-chart";

const VIEWS = [
  { key: "line", label: "선", title: "총자산 추이", icon: "M3 17l5-5 4 3 8-8" },
  { key: "pie", label: "원형", title: "자산 구성", icon: "M12 3a9 9 0 1 0 9 9h-9Z M15 3.5A9 9 0 0 1 20.5 9H15Z" },
] as const;

export function PortfolioChart({
  initialView,
  points,
  groups,
}: {
  initialView: ChartView;
  points: TrendPoint[];
  groups: GroupSum[];
}) {
  const [view, setView] = useState(initialView);

  function select(next: ChartView) {
    setView(next);
    // 다음 방문에도 같은 그래프로 열리도록
    rememberChartView(next);
  }

  return (
    <section className="rounded-2xl bg-surface p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{VIEWS.find((v) => v.key === view)!.title}</h2>
        <div className="flex rounded-lg bg-bg p-0.5" role="group" aria-label="그래프 종류">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => select(v.key)}
              aria-pressed={view === v.key}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                view === v.key ? "bg-surface text-text shadow-sm" : "text-muted"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="size-3.5"
              >
                <path d={v.icon} />
              </svg>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      {view === "line" ? <TrendChart points={points} /> : <CompositionDonut groups={groups} />}
    </section>
  );
}
