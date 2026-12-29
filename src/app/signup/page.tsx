import { Suspense } from "react";
import { connection } from "next/server";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="mb-1 text-2xl font-bold">회원가입</h1>
      <p className="mb-6 text-sm text-muted">비밀번호를 찾을 방법이 없으니 잘 기억해 두세요.</p>
      <Suspense>
        <Form />
      </Suspense>
    </div>
  );
}

// SIGNUP_CODE는 배포 환경변수라 요청 시점에 읽는다
async function Form() {
  await connection();
  return <SignupForm requireCode={Boolean(process.env.SIGNUP_CODE)} />;
}
