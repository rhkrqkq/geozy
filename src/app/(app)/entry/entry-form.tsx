"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ACCOUNT_TYPE_LABEL, formatKRW, formatSigned, isDebt } from "@/lib/format";
import type { AccountType } from "@/db/schema";
import { saveBalances } from "./actions";

export type EntryRow = {
  id: number;
  name: string;
  type: AccountType;
  current: number | null; // 이 날짜에 기록된 값
  previous: { date: string; amount: number } | null; // 이 날짜 이전 마지막 기록
};

const toText = (n: number | null) => (n === null ? "" : n.toLocaleString("ko-KR"));
const toNumber = (s: string) => {
  const digits = s.replace(/[^\d-]/g, "");
  return digits === "" || digits === "-" ? null : Number(digits);
};

// 부채는 양수로 보여주고 입력받되 음수로 저장
const signOf = (type: AccountType) => (isDebt(type) ? -1 : 1);
const toDisplay = (type: AccountType, n: number | null) => (n === null ? null : n * signOf(type));
const toStored = (type: AccountType, text: string) => {
  const n = toNumber(text);
  return n === null ? null : isDebt(type) ? -Math.abs(n) : n;
};

export function EntryForm({ date, rows }: { date: string; rows: EntryRow[] }) {
  const router = useRouter();
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      rows.map((r) => [r.id, toText(toDisplay(r.type, r.current ?? r.previous?.amount ?? null))]),
    ),
  );
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const total = rows.reduce((sum, r) => sum + (toStored(r.type, values[r.id]) ?? 0), 0);

  function submit() {
    setMessage(null);
    startTransition(async () => {
      try {
        await saveBalances(
          date,
          rows.map((r) => ({ accountId: r.id, amount: toStored(r.type, values[r.id]) })),
        );
        setMessage("저장했어요.");
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "저장에 실패했어요.");
      }
    });
  }

  return (
    <div className="space-y-4">
      <input
        type="date"
        value={date}
        onChange={(e) => e.target.value && router.push(`/entry?date=${e.target.value}`)}
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-base"
      />

      <div className="divide-y divide-border rounded-2xl bg-surface px-4">
        {rows.map((r) => {
          const value = toStored(r.type, values[r.id]);
          const diff = value !== null && r.previous ? value - r.previous.amount : null;
          return (
            <label key={r.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{r.name}</p>
                <p className="truncate text-xs text-muted">
                  {ACCOUNT_TYPE_LABEL[r.type]}
                  {isDebt(r.type) && " · 남은 금액"}
                  {r.current === null && r.previous && ` · ${r.previous.date.slice(5)} 값 불러옴`}
                  {diff !== null && diff !== 0 && (
                    <span className={diff > 0 ? "text-up" : "text-down"}> · {formatSigned(diff)}</span>
                  )}
                </p>
              </div>
              <input
                inputMode="numeric"
                value={values[r.id]}
                placeholder="미입력"
                onChange={(e) => {
                  const n = toNumber(e.target.value);
                  setValues((v) => ({ ...v, [r.id]: n === null ? "" : toText(n) }));
                }}
                className="tabular w-40 rounded-lg border border-border bg-bg px-3 py-2 text-right outline-none focus:border-accent"
              />
            </label>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-2xl bg-surface px-4 py-3">
        <span className="text-sm text-muted">합계</span>
        <span className="tabular text-lg font-bold">{formatKRW(total)}</span>
      </div>

      <button
        onClick={submit}
        disabled={pending}
        className="w-full rounded-xl bg-accent py-3 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "저장 중…" : `${date} 잔액 저장`}
      </button>
      {message && <p className="text-center text-sm text-muted">{message}</p>}
    </div>
  );
}
