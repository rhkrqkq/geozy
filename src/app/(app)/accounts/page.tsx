import { Suspense } from "react";
import { connection } from "next/server";
import { AccountFields } from "@/components/account-form";
import { getAccounts } from "@/lib/queries";
import { getUserId } from "@/lib/session";
import { AccountRow } from "./account-row";
import { createAccount } from "./actions";

export default function AccountsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">계좌</h1>
      <form action={createAccount} className="flex flex-wrap gap-2 rounded-2xl bg-surface p-4">
        <AccountFields />
        <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">추가</button>
      </form>
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <AccountList />
      </Suspense>
      <p className="text-xs text-muted">
        보관한 계좌는 입력 화면에서 숨겨지고 과거 기록은 그래프에 남아요. 해지한 계좌라면 마지막 날 잔액을 0으로 입력한 뒤 보관하세요. 삭제는 보관 후에만 가능해요.
      </p>
    </div>
  );
}

async function AccountList() {
  await connection();
  const list = await getAccounts(await getUserId(), { includeArchived: true });
  if (list.length === 0) {
    return <p className="py-8 text-center text-sm text-muted">먼저 잔액을 기록할 계좌를 추가하세요.</p>;
  }
  return (
    <div className="divide-y divide-border rounded-2xl bg-surface px-4">
      {list.map((a) => (
        <AccountRow key={a.id} account={a} />
      ))}
    </div>
  );
}
