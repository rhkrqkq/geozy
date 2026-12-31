"use client";

import { useState, useTransition } from "react";
import { setGoal } from "@/app/(app)/actions";
import { formatCompact, formatKRW, formatSigned } from "@/lib/format";
import { formatMonths, type GoalForecast } from "@/lib/goal";

const PRESETS = [1e8, 3e8, 5e8, 1e9];

export function GoalCard({
  goal,
  current,
  forecast,
}: {
  goal: number | null;
  current: number;
  forecast: GoalForecast | null;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(goal ? goal.toLocaleString("ko-KR") : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(amount: number | null) {
    setError(null);
    startTransition(async () => {
      try {
        await setGoal(amount);
        setEditing(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "저장에 실패했어요.");
      }
    });
  }

  if (editing || goal === null) {
    const amount = Number(text.replace(/[^\d]/g, "")) || null;
    if (!editing) {
      return (
        <button
          onClick={() => setEditing(true)}
          className="flex w-full items-center justify-between rounded-2xl border border-dashed border-border px-4 py-3 text-left text-sm"
        >
          <span>
            <span className="font-semibold">목표 금액 정하기</span>
            <span className="block text-xs text-muted">지금 속도라면 언제 도달하는지 알려드려요.</span>
          </span>
          <span className="text-accent">＋</span>
        </button>
      );
    }
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(amount);
        }}
        className="rounded-2xl bg-surface p-4"
      >
        <label className="mb-2 block text-sm font-semibold" htmlFor="goal">
          목표 순자산
        </label>
        <div className="relative mb-2">
          <input
            id="goal"
            inputMode="numeric"
            autoFocus
            value={text}
            placeholder="예: 100,000,000"
            onChange={(e) => {
              const n = e.target.value.replace(/[^\d]/g, "");
              setText(n ? Number(n).toLocaleString("ko-KR") : "");
            }}
            className="tabular w-full rounded-lg border border-border bg-bg py-2 pr-8 pl-3 text-right outline-none focus:border-accent"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">원</span>
        </div>
        <div className="mb-3 flex gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setText(p.toLocaleString("ko-KR"))}
              className="flex-1 rounded-lg bg-bg py-1.5 text-xs text-muted"
            >
              {formatCompact(p)}
            </button>
          ))}
        </div>
        {error && <p className="mb-2 text-sm text-up">{error}</p>}
        <div className="flex justify-end gap-2">
          {goal !== null && (
            <button type="button" onClick={() => save(null)} className="mr-auto px-2 text-sm text-muted">
              목표 해제
            </button>
          )}
          <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 text-sm text-muted">
            취소
          </button>
          <button
            disabled={pending || !amount}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
          >
            {pending ? "저장 중…" : "저장"}
          </button>
        </div>
      </form>
    );
  }

  const progress = Math.min(Math.max(current / goal, 0), 1);
  return (
    <section className="rounded-2xl bg-surface p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="font-semibold">목표 {formatCompact(goal)}원</h2>
        <button onClick={() => setEditing(true)} className="text-sm text-muted hover:text-text">
          수정
        </button>
      </div>
      <div
        className="mb-2 h-2.5 overflow-hidden rounded-full bg-bg"
        role="progressbar"
        aria-valuenow={Math.round(progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="목표 달성률"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="mb-3 flex justify-between text-xs text-muted">
        <span className="tabular">{(progress * 100).toFixed(1)}% 달성</span>
        {current < goal && <span className="tabular">남은 금액 {formatKRW(goal - current)}</span>}
      </div>
      <ForecastText forecast={forecast} />
    </section>
  );
}

function ForecastText({ forecast }: { forecast: GoalForecast | null }) {
  if (!forecast) return null;
  switch (forecast.status) {
    case "achieved":
      return <p className="text-sm font-semibold text-accent">목표를 달성했어요! 🎉 새 목표를 정해 보세요.</p>;
    case "insufficient":
      return (
        <p className="text-sm text-muted">
          기록이 2주 이상 쌓이면 달성 예상 시점을 알려드려요.
          {forecast.spanDays > 0 && ` (지금 ${Math.floor(forecast.spanDays)}일치)`}
        </p>
      );
    case "declining":
      return (
        <p className="text-sm text-muted">
          최근 자산이 월 평균 <span className="tabular text-down">{formatSigned(Math.round(forecast.perMonth))}</span>{" "}
          변하고 있어 지금 추세로는 도달하기 어려워요.
        </p>
      );
    case "on-track": {
      const [y, m] = forecast.eta.split("-");
      return (
        <div className="rounded-xl bg-bg p-3">
          <p className="text-sm">
            지금 속도면 <span className="font-semibold">약 {formatMonths(forecast.months)}</span> 뒤,{" "}
            <span className="font-semibold text-accent">
              {y}년 {Number(m)}월
            </span>
            쯤 도달해요.
          </p>
          <p className="mt-1 text-xs text-muted">
            최근 {forecast.basisDays}일 기록 기준 월 평균{" "}
            <span className="tabular text-up">{formatSigned(Math.round(forecast.perMonth))}</span>
          </p>
        </div>
      );
    }
  }
}
