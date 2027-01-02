"use client";

import { useActionState } from "react";
import { AuthField } from "@/components/auth-field";
import { changePassword } from "./actions";

export function PasswordForm() {
  const [message, action, pending] = useActionState(changePassword, null);

  return (
    <form action={action} className="space-y-2.5 rounded-2xl bg-surface p-4">
      <h2 className="text-sm font-semibold">비밀번호 변경</h2>
      <AuthField type="password" name="current" placeholder="현재 비밀번호" autoComplete="current-password" />
      <AuthField type="password" name="password" placeholder="새 비밀번호 (8자 이상)" autoComplete="new-password" minLength={8} />
      <AuthField type="password" name="confirm" placeholder="새 비밀번호 확인" autoComplete="new-password" minLength={8} />
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-muted" : "text-up"}`}>
          {message.text}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full rounded-xl bg-accent py-3 font-semibold text-on-accent disabled:opacity-50"
      >
        {pending ? "변경 중…" : "비밀번호 변경"}
      </button>
    </form>
  );
}
