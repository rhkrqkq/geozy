"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ACCOUNT_TYPE_LABEL, ASSET_GROUPS, formatKRW, formatSigned, groupColor, isDebt } from "@/lib/format";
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

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const weekday = (date: string) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

export function EntryForm({ date, today, rows }: { date: string; today: string; rows: EntryRow[] }) {
  const router = useRouter();
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      rows.map((r) => [r.id, toText(toDisplay(r.type, r.current ?? r.previous?.amount ?? null))]),
    ),
  );
  // DB에 저장된 상태. 이전 날짜에서 불러온 값은 저장 전까지 미저장으로 봄
  const [saved, setSaved] = useState(() =>
    Object.fromEntries(rows.map((r) => [r.id, toText(toDisplay(r.type, r.current))])),
  );
  const [edited, setEdited] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const inputs = useRef(new Map<number, HTMLInputElement>());

  const total = rows.reduce((sum, r) => sum + (toStored(r.type, values[r.id]) ?? 0), 0);
  const dirty = rows.some((r) => values[r.id] !== saved[r.id]);
  const order = ASSET_GROUPS.flatMap((g) => rows.filter((r) => (g.types as readonly AccountType[]).includes(r.type)));

  function go(next: string) {
    if (next === date) return;
    if (edited && dirty && !confirm("저장하지 않은 입력이 있어요. 다른 날짜로 이동할까요?")) return;
    router.push(next === today ? "/entry" : `/entry?date=${next}`);
  }

  function submit() {
    setMessage(null);
    startTransition(async () => {
      try {
        await saveBalances(
          date,
          rows.map((r) => ({ accountId: r.id, amount: toStored(r.type, values[r.id]) })),
        );
        setSaved(values);
        setEdited(false);
        setMessage({ ok: true, text: "저장했어요." });
        setTimeout(() => setMessage(null), 2500);
      } catch (e) {
        setMessage({ ok: false, text: e instanceof Error ? e.message : "저장에 실패했어요." });
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => go(shiftDate(date, -1))}
          aria-label="이전 날짜"
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface text-lg text-muted"
        >
          ‹
        </button>
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">날짜</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && go(e.target.value)}
            className="tabular h-12 w-full rounded-xl border border-border bg-surface px-4 text-center text-base"
          />
        </label>
        <button
          type="button"
          onClick={() => go(shiftDate(date, 1))}
          disabled={date >= today}
          aria-label="다음 날짜"
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface text-lg text-muted disabled:opacity-30"
        >
          ›
        </button>
      </div>
      <p className="-mt-2 text-center text-xs text-muted">
        {weekday(date)}요일
        {date === today ? " · 오늘" : (
          <>
            {" · "}
            <button type="button" onClick={() => go(today)} className="font-semibold text-accent">
              오늘로 이동
            </button>
          </>
        )}
      </p>

      {ASSET_GROUPS.map((g) => {
        const groupRows = rows.filter((r) => (g.types as readonly AccountType[]).includes(r.type));
        if (groupRows.length === 0) return null;
        return (
          <section key={g.key}>
            <h2 className="mb-1.5 flex items-center gap-2 px-1 text-sm font-semibold text-muted">
              <span className="size-2 rounded-sm" style={{ background: groupColor(g.key) }} />
              {g.label}
            </h2>
            <div className="divide-y divide-border rounded-2xl bg-surface px-4">
              {groupRows.map((r) => {
                const value = toStored(r.type, values[r.id]);
                const diff = value !== null && r.previous ? value - r.previous.amount : null;
                const unsaved = values[r.id] !== saved[r.id];
                const next = order[order.indexOf(r) + 1];
                return (
                  <label key={r.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {r.name}
                        {unsaved && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-accent align-middle" aria-label="저장 안 됨" />}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {ACCOUNT_TYPE_LABEL[r.type]}
                        {isDebt(r.type) && " · 남은 금액"}
                        {r.current === null && r.previous && ` · ${r.previous.date.slice(5)} 값 불러옴`}
                        {diff !== null && diff !== 0 && (
                          <span className={diff > 0 ? "text-up" : "text-down"}> · {formatSigned(diff)}</span>
                        )}
                      </p>
                    </div>
                    <div className="relative">
                      <input
                        ref={(el) => {
                          if (el) inputs.current.set(r.id, el);
                          else inputs.current.delete(r.id);
                        }}
                        inputMode="numeric"
                        enterKeyHint={next ? "next" : "done"}
                        value={values[r.id]}
                        placeholder="미입력"
                        onChange={(e) => {
                          const n = toNumber(e.target.value);
                          setValues((v) => ({ ...v, [r.id]: n === null ? "" : toText(n) }));
                          setEdited(true);
                        }}
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          if (next) inputs.current.get(next.id)?.focus();
                          else e.currentTarget.blur();
                        }}
                        className="tabular w-40 rounded-lg border border-border bg-bg py-2 pr-7 pl-3 text-right outline-none focus:border-accent"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">
                        원
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        );
      })}

      <p className="px-1 text-xs text-muted">값을 지우고 저장하면 이 날짜의 기록이 삭제돼요.</p>

      {/* 모바일 하단 탭바 위에 고정 */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-1 rounded-2xl border border-border bg-surface/95 p-3 shadow-lg backdrop-blur sm:bottom-4">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <span className="text-sm text-muted">
            합계
            {dirty && !pending && <span className="ml-2 text-xs text-accent">저장 안 됨</span>}
          </span>
          <span className="tabular text-lg font-bold">{formatKRW(total)}</span>
        </div>
        <button
          onClick={submit}
          disabled={pending}
          className="w-full rounded-xl bg-accent py-3 font-semibold text-on-accent disabled:opacity-50"
        >
          {pending ? "저장 중…" : `${date.slice(5).replace("-", "월 ")}일 잔액 저장`}
        </button>
        {message && (
          <p role="status" className={`mt-2 text-center text-sm ${message.ok ? "text-muted" : "text-up"}`}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
