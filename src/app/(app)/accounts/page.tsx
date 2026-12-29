import { Suspense } from "react";
import { connection } from "next/server";
import { getAccounts } from "@/lib/queries";
import { getUserId } from "@/lib/session";
import { AccountRow } from "./account-row";
import { NewAccountForm } from "./new-account-form";
import { PageSkeleton } from "@/components/skeleton";

export default function AccountsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">계좌</h1>
      <NewAccountForm />
      <Suspense fallback={<PageSkeleton blocks={["h-6 w-24", "h-64"]} />}>
        <AccountList />
      </Suspense>
    </div>
  );
}

async function AccountList() {
  await connection();
  const list = await getAccounts(await getUserId(), { includeArchived: true });
  if (list.length === 0) {
    return <p className="py-8 text-center text-sm text-muted">먼저 잔액을 기록할 계좌를 추가하세요.</p>;
  }
  const active = list.filter((a) => !a.archived);
  const archived = list.filter((a) => a.archived);

  return (
    <>
      <section>
        <h2 className="mb-1.5 px-1 text-sm font-semibold text-muted">사용 중 {active.length}</h2>
        {active.length === 0 ? (
          <p className="rounded-2xl bg-surface py-6 text-center text-sm text-muted">사용 중인 계좌가 없어요.</p>
        ) : (
          <div className="divide-y divide-border rounded-2xl bg-surface px-4">
            {active.map((a) => (
              <AccountRow key={a.id} account={a} />
            ))}
          </div>
        )}
        <p className="mt-2 px-1 text-xs text-muted">
          해지한 계좌는 마지막 날 잔액을 0으로 입력한 뒤 보관하세요. 입력 화면에서 숨겨지고 과거 기록은 그래프에 남아요.
        </p>
      </section>

      {archived.length > 0 && (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-1 px-1 text-sm font-semibold text-muted">
            <span className="transition-transform group-open:rotate-90">›</span>
            보관한 계좌 {archived.length}
          </summary>
          <div className="mt-1.5 divide-y divide-border rounded-2xl bg-surface px-4">
            {archived.map((a) => (
              <AccountRow key={a.id} account={a} />
            ))}
          </div>
          <p className="mt-2 px-1 text-xs text-muted">삭제하면 그 계좌의 모든 잔액 기록이 함께 지워져요.</p>
        </details>
      )}
    </>
  );
}
