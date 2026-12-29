"use client";

import { useState, useTransition } from "react";
import type { Account } from "@/db/schema";
import { AccountFields } from "@/components/account-form";
import { ACCOUNT_TYPE_LABEL, groupColor, groupOf } from "@/lib/format";
import { deleteAccount, setArchived, updateAccount } from "./actions";

export function AccountRow({ account }: { account: Account }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  if (editing) {
    return (
      <form
        action={async (fd) => {
          await updateAccount(account.id, fd);
          setEditing(false);
        }}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        className="flex flex-wrap gap-2 py-3"
      >
        <AccountFields account={account} />
        <div className="flex w-full justify-end gap-2 sm:w-auto">
          <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 text-sm text-muted">
            취소
          </button>
          <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent">저장</button>
        </div>
      </form>
    );
  }

  return (
    <div className={`flex items-center gap-3 py-3 ${pending ? "opacity-50" : ""}`}>
      <span
        className={`size-2.5 shrink-0 rounded-sm ${account.archived ? "opacity-40" : ""}`}
        style={{ background: groupColor(groupOf(account.type)) }}
      />
      <div className={`min-w-0 flex-1 ${account.archived ? "text-muted" : ""}`}>
        <p className="truncate font-medium">{account.name}</p>
        <p className="text-xs text-muted">{ACCOUNT_TYPE_LABEL[account.type]}</p>
      </div>
      <div className="-mr-2 flex shrink-0 text-sm text-muted">
        <button onClick={() => setEditing(true)} className="px-2 py-2 hover:text-text">
          수정
        </button>
        <button
          disabled={pending}
          onClick={() => startTransition(() => setArchived(account.id, !account.archived))}
          className="px-2 py-2 hover:text-text"
        >
          {account.archived ? "복원" : "보관"}
        </button>
        {account.archived && (
          <button
            disabled={pending}
            className="px-2 py-2 text-up"
            onClick={() => {
              if (confirm(`'${account.name}'과 모든 잔액 기록을 삭제할까요? 되돌릴 수 없어요.`)) {
                startTransition(() => deleteAccount(account.id));
              }
            }}
          >
            삭제
          </button>
        )}
      </div>
    </div>
  );
}
