"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthField } from "@/components/auth-field";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  const next = useSearchParams().get("next") ?? "/";

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <AuthField name="username"
        defaultValue={state?.username} placeholder="아이디" autoComplete="username" autoCapitalize="none" autoFocus />
      <AuthField type="password" name="password" placeholder="비밀번호" autoComplete="current-password" />
      {state && <p className="text-sm text-up">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-xl bg-accent py-3 font-semibold text-on-accent disabled:opacity-50"
      >
        {pending ? "확인 중…" : "로그인"}
      </button>
      <p className="text-center text-sm text-muted">
        계정이 없나요?{" "}
        <Link href="/signup" className="font-medium text-accent">
          회원가입
        </Link>
      </p>
    </form>
  );
}
