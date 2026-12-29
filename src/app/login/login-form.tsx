"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  const next = useSearchParams().get("next") ?? "/";

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <input
        type="password"
        name="password"
        placeholder="비밀번호"
        autoComplete="current-password"
        autoFocus
        required
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 outline-none focus:border-accent"
      />
      {error && <p className="text-sm text-up">{error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-xl bg-accent py-3 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "확인 중…" : "로그인"}
      </button>
    </form>
  );
}
