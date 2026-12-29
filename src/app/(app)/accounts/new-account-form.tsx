"use client";

import { useActionState } from "react";
import { AccountFields } from "@/components/account-form";
import { createAccount } from "./actions";

type State = { ok: boolean; text: string } | null;

export function NewAccountForm() {
  const [message, action, pending] = useActionState<State, FormData>(async (_, fd) => {
    try {
      await createAccount(fd);
      return { ok: true, text: `'${String(fd.get("name")).trim()}' 계좌를 추가했어요.` };
    } catch (e) {
      return { ok: false, text: e instanceof Error ? e.message : "추가에 실패했어요." };
    }
  }, null);

  return (
    <form action={action} className="rounded-2xl bg-surface p-4">
      <h2 className="mb-3 text-sm font-semibold">새 계좌</h2>
      <div className="flex flex-wrap gap-2">
        <AccountFields />
        <button
          disabled={pending}
          className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50 sm:w-auto"
        >
          {pending ? "추가 중…" : "추가"}
        </button>
      </div>
      {message && (
        <p role="status" className={`mt-2 text-sm ${message.ok ? "text-muted" : "text-up"}`}>
          {message.text}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">대출은 갚을 금액을 양수로 입력하면 부채로 계산돼요.</p>
    </form>
  );
}
