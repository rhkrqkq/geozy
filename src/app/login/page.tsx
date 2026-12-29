import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="mb-1 text-2xl font-bold">geozy</h1>
      <p className="mb-6 text-sm text-muted">내 자산 포트폴리오</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
