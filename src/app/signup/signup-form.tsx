"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthField } from "@/components/auth-field";
import { signup } from "../login/actions";

export function SignupForm({ requireCode }: { requireCode: boolean }) {
  const [state, action, pending] = useActionState(signup, null);

  return (
    <form action={action} className="space-y-3">
      <AuthField
        name="username"
        defaultValue={state?.username}
        placeholder="아이디 (영문 소문자·숫자·_ 4~20자)"
        autoComplete="username"
        autoCapitalize="none"
        pattern="[a-z0-9_]{4,20}"
        autoFocus
      />
      <AuthField type="password" name="password" placeholder="비밀번호 (8자 이상)" autoComplete="new-password" minLength={8} />
      <AuthField type="password" name="confirm" placeholder="비밀번호 확인" autoComplete="new-password" minLength={8} />
      {requireCode && <AuthField name="code" placeholder="초대 코드" autoComplete="off" />}
      {state && <p className="text-sm text-up">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-xl bg-accent py-3 font-semibold text-on-accent disabled:opacity-50"
      >
        {pending ? "가입 중…" : "가입하기"}
      </button>
      <p className="text-center text-sm text-muted">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="font-medium text-accent">
          로그인
        </Link>
      </p>
    </form>
  );
}
