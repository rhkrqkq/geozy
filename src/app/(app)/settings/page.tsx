import { Suspense } from "react";
import { PageSkeleton } from "@/components/skeleton";
import { getProfile } from "@/lib/queries";
import { getUserId } from "@/lib/session";
import { logout } from "../../login/actions";
import { PasswordForm } from "./password-form";

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">설정</h1>
      <Suspense fallback={<PageSkeleton blocks={["h-24"]} />}>
        <Profile />
      </Suspense>
      <PasswordForm />
      <form action={logout}>
        <button className="w-full rounded-2xl bg-surface py-3 font-semibold text-up">로그아웃</button>
      </form>
    </div>
  );
}

async function Profile() {
  const profile = await getProfile(await getUserId());
  return (
    <dl className="divide-y divide-border rounded-2xl bg-surface px-4">
      <div className="flex justify-between py-3">
        <dt className="text-muted">아이디</dt>
        <dd className="font-medium">{profile?.username}</dd>
      </div>
      <div className="flex justify-between py-3">
        <dt className="text-muted">가입일</dt>
        <dd className="font-medium">{profile && joinedDate(profile.createdAt)}</dd>
      </div>
    </dl>
  );
}

// createdAt은 CURRENT_TIMESTAMP(UTC, 'YYYY-MM-DD HH:MM:SS') → 한국 날짜
function joinedDate(createdAt: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(`${createdAt.replace(" ", "T")}Z`));
}
