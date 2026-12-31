"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ACCOUNT_TYPE_LABEL,
  ASSET_GROUPS,
  formatCompact,
  formatKRW,
  formatRate,
  formatSigned,
  groupColor,
  isDebt,
} from "@/lib/format";
import type { AccountType } from "@/db/schema";
import { saveBalances } from "./actions";
import { ScreenshotImport } from "./screenshot-import";

export type EntryRow = {
  id: number;
  name: string;
  type: AccountType;
  current: number | null; // 이 날짜에 기록된 값
  previous: { date: string; amount: number } | null; // 이 날짜 이전 마지막 기록
  // 투자 계좌만: 이 날짜의 원금, 이전 기록 중 마지막 원금
  principal: { current: number | null; previous: number | null } | null;
};

// 입력칸 키: 평가액/잔액은 a{id}, 원금은 p{id}
const amountKey = (id: number) => `a${id}`;
const principalKey = (id: number) => `p${id}`;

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

function initialValues(rows: EntryRow[], carryForward: boolean): Record<string, string> {
  return Object.fromEntries(
    rows.flatMap((r) => {
      const amount = carryForward ? (r.current ?? r.previous?.amount ?? null) : r.current;
      const entries: [string, string][] = [[amountKey(r.id), toText(toDisplay(r.type, amount))]];
      if (r.principal) {
        const p = carryForward ? (r.principal.current ?? r.principal.previous) : r.principal.current;
        entries.push([principalKey(r.id), toText(p)]);
      }
      return entries;
    }),
  );
}

function MoneyInput(props: React.ComponentProps<"input">) {
  return (
    <div className="relative">
      <input
        {...props}
        className="tabular w-40 rounded-lg border border-border bg-bg py-2 pr-7 pl-3 text-right outline-none focus:border-accent"
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">원</span>
    </div>
  );
}

export function EntryForm({ date, today, rows }: { date: string; today: string; rows: EntryRow[] }) {
  const router = useRouter();
  const [values, setValues] = useState(() => initialValues(rows, true));
  // DB에 저장된 상태. 이전 날짜에서 불러온 값은 저장 전까지 미저장으로 봄
  const [saved, setSaved] = useState(() => initialValues(rows, false));
  const [edited, setEdited] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement>());

  const total = rows.reduce((sum, r) => sum + (toStored(r.type, values[amountKey(r.id)]) ?? 0), 0);
  const dirty = Object.keys(values).some((k) => values[k] !== saved[k]);
  // Enter로 이동할 입력칸 순서 (화면 순서와 같게)
  const fieldOrder = ASSET_GROUPS.flatMap((g) =>
    rows
      .filter((r) => (g.types as readonly AccountType[]).includes(r.type))
      .flatMap((r) => (r.principal ? [amountKey(r.id), principalKey(r.id)] : [amountKey(r.id)])),
  );

  function setField(key: string, text: string) {
    const n = toNumber(text);
    setValues((v) => ({ ...v, [key]: n === null ? "" : toText(n) }));
    setEdited(true);
  }

  // 스크린샷에서 고른 금액을 입력칸에 채움 (저장은 사용자가 확인 후)
  function applyScreenshot(amounts: Map<number, number>) {
    setValues((v) => {
      const next = { ...v };
      for (const [id, amount] of amounts) next[amountKey(id)] = toText(Math.abs(amount));
      return next;
    });
    setEdited(true);
    setMessage({ ok: true, text: `${amounts.size}개 계좌에 채웠어요. 확인 후 저장하세요.` });
  }

  function inputProps(key: string) {
    const next = fieldOrder[fieldOrder.indexOf(key) + 1];
    return {
      ref: (el: HTMLInputElement | null) => {
        if (el) inputs.current.set(key, el);
        else inputs.current.delete(key);
      },
      inputMode: "numeric" as const,
      enterKeyHint: next ? ("next" as const) : ("done" as const),
      value: values[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => setField(key, e.target.value),
      onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.target.select(),
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (next) inputs.current.get(next)?.focus();
        else e.currentTarget.blur();
      },
    };
  }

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
          rows.map((r) => ({
            accountId: r.id,
            amount: toStored(r.type, values[amountKey(r.id)]),
            principal: r.principal ? toNumber(values[principalKey(r.id)]) : null,
          })),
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

      <ScreenshotImport accounts={rows} onApply={applyScreenshot} />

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
                const value = toStored(r.type, values[amountKey(r.id)]);
                const diff = value !== null && r.previous ? value - r.previous.amount : null;
                const principal = r.principal ? toNumber(values[principalKey(r.id)]) : null;
                const unsaved =
                  values[amountKey(r.id)] !== saved[amountKey(r.id)] ||
                  (r.principal !== null && values[principalKey(r.id)] !== saved[principalKey(r.id)]);
                return (
                  <div key={r.id} className="py-3">
                    <label className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {r.name}
                          {unsaved && (
                            <span
                              className="ml-1.5 inline-block size-1.5 rounded-full bg-accent align-middle"
                              aria-label="저장 안 됨"
                            />
                          )}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {ACCOUNT_TYPE_LABEL[r.type]}
                          {isDebt(r.type) && " · 남은 금액"}
                          {r.principal && " · 평가액"}
                          {r.current === null && r.previous && ` · ${r.previous.date.slice(5)} 값 불러옴`}
                          {diff !== null && diff !== 0 && (
                            <span className={diff > 0 ? "text-up" : "text-down"}> · {formatSigned(diff)}</span>
                          )}
                        </p>
                      </div>
                      <MoneyInput placeholder="미입력" {...inputProps(amountKey(r.id))} />
                    </label>
                    {r.principal && (
                      <label className="mt-2 flex items-center gap-3">
                        <div className="min-w-0 flex-1 text-xs text-muted">
                          <p>원금 (넣은 돈)</p>
                          {value !== null && principal ? (
                            <p className={value - principal > 0 ? "text-up" : value < principal ? "text-down" : ""}>
                              {formatRate((value - principal) / principal)} · {value - principal > 0 ? "+" : ""}
                              {formatCompact(value - principal)}원
                            </p>
                          ) : null}
                        </div>
                        <MoneyInput placeholder="선택" {...inputProps(principalKey(r.id))} />
                      </label>
                    )}
                  </div>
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
