"use server";

import { and, eq, max } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { ACCOUNT_TYPES, accounts, type AccountType } from "@/db/schema";
import { getUserId } from "@/lib/session";

function parse(formData: FormData): { name: string; type: AccountType } {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type")) as AccountType;
  if (!name) throw new Error("계좌 이름을 입력하세요.");
  if (!ACCOUNT_TYPES.includes(type)) throw new Error("잘못된 계좌 유형입니다.");
  return { name, type };
}

// 본인 계좌만 수정되도록 항상 userId 조건을 함께 건다
const own = (userId: number, id: number) => and(eq(accounts.id, id), eq(accounts.userId, userId));

export async function createAccount(formData: FormData) {
  const userId = await getUserId();
  const [{ last }] = await db
    .select({ last: max(accounts.sortOrder) })
    .from(accounts)
    .where(eq(accounts.userId, userId));
  await db.insert(accounts).values({ ...parse(formData), userId, sortOrder: (last ?? 0) + 1 });
  refresh();
}

export async function updateAccount(id: number, formData: FormData) {
  const userId = await getUserId();
  await db.update(accounts).set(parse(formData)).where(own(userId, id));
  refresh();
}

export async function setArchived(id: number, archived: boolean) {
  const userId = await getUserId();
  await db.update(accounts).set({ archived }).where(own(userId, id));
  refresh();
}

export async function deleteAccount(id: number) {
  const userId = await getUserId();
  await db.delete(accounts).where(own(userId, id));
  refresh();
}
