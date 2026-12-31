"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { accounts, balances } from "@/db/schema";
import { getUserId } from "@/lib/session";

export type EntryInput = { accountId: number; amount: number | null; principal?: number | null };

// amount가 null이면 그 날짜 기록을 지움
export async function saveBalances(date: string, entries: EntryInput[]) {
  const userId = await getUserId();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("잘못된 날짜입니다.");

  const owned = new Set(
    (await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.userId, userId))).map((a) => a.id),
  );
  if (entries.some((e) => !owned.has(e.accountId))) throw new Error("본인 계좌가 아닙니다.");

  await db.transaction(async (tx) => {
    for (const { accountId, amount, principal = null } of entries) {
      if (amount === null) {
        await tx
          .delete(balances)
          .where(and(eq(balances.accountId, accountId), eq(balances.date, date)));
      } else {
        if (!Number.isSafeInteger(amount)) throw new Error("잘못된 금액입니다.");
        if (principal !== null && !(Number.isSafeInteger(principal) && principal >= 0)) {
          throw new Error("잘못된 원금입니다.");
        }
        await tx
          .insert(balances)
          .values({ accountId, date, amount, principal })
          .onConflictDoUpdate({ target: [balances.accountId, balances.date], set: { amount, principal } });
      }
    }
  });
  refresh();
}
