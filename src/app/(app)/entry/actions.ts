"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { balances } from "@/db/schema";
import { requireAuth } from "@/lib/session";

export type EntryInput = { accountId: number; amount: number | null };

// amount가 null이면 그 날짜 기록을 지움
export async function saveBalances(date: string, entries: EntryInput[]) {
  await requireAuth();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("잘못된 날짜입니다.");

  await db.transaction(async (tx) => {
    for (const { accountId, amount } of entries) {
      if (amount === null) {
        await tx
          .delete(balances)
          .where(and(eq(balances.accountId, accountId), eq(balances.date, date)));
      } else {
        if (!Number.isSafeInteger(amount)) throw new Error("잘못된 금액입니다.");
        await tx
          .insert(balances)
          .values({ accountId, date, amount })
          .onConflictDoUpdate({ target: [balances.accountId, balances.date], set: { amount } });
      }
    }
  });
  refresh();
}
