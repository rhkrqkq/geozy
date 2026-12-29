"use client";

import { useState } from "react";
import type { Account } from "@/db/schema";
import { AccountFields } from "@/components/account-form";
import { ACCOUNT_TYPE_LABEL } from "@/lib/format";
import { deleteAccount, setArchived, updateAccount } from "./actions";

export function AccountRow({ account }: { account: Account }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <form
        action={async (fd) => {
          await updateAccount(account.id, fd);
          setEditing(false);
        }}
        className="flex flex-wrap gap-2 py-3"
      >
        <AccountFields account={account} />
        <div className="flex gap-2">
          <button className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white">저장</button>
          <button type="button" onClick={() => setEditing(false)} className="px-2 text-sm text-muted">
            취소
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className={`flex items-center gap-3 py-3 ${account.archived ? "opacity-50" : ""}`}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{account.name}</p>
        <p className="text-xs text-muted">{ACCOUNT_TYPE_LABEL[account.type]}</p>
      </div>
      <div className="flex shrink-0 gap-3 text-sm text-muted">
        <button onClick={() => setEditing(true)}>수정</button>
        <button onClick={() => setArchived(account.id, !account.archived)}>
          {account.archived ? "복원" : "보관"}
        </button>
        {account.archived && (
          <button
            className="text-up"
            onClick={() => {
              if (confirm(`'${account.name}'과 모든 잔액 기록을 삭제할까요?`)) deleteAccount(account.id);
            }}
          >
            삭제
          </button>
        )}
      </div>
    </div>
  );
}
