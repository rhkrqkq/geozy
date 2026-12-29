"use server";

import { eq, max } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { ACCOUNT_TYPES, accounts, type AccountType } from "@/db/schema";
import { requireAuth } from "@/lib/session";

function parse(formData: FormData): { name: string; type: AccountType } {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type")) as AccountType;
  if (!name) throw new Error("계좌 이름을 입력하세요.");
  if (!ACCOUNT_TYPES.includes(type)) throw new Error("잘못된 계좌 유형입니다.");
  return { name, type };
}

export async function createAccount(formData: FormData) {
  await requireAuth();
  const [{ last }] = await db.select({ last: max(accounts.sortOrder) }).from(accounts);
  await db.insert(accounts).values({ ...parse(formData), sortOrder: (last ?? 0) + 1 });
  refresh();
}

export async function updateAccount(id: number, formData: FormData) {
  await requireAuth();
  await db.update(accounts).set(parse(formData)).where(eq(accounts.id, id));
  refresh();
}

export async function setArchived(id: number, archived: boolean) {
  await requireAuth();
  await db.update(accounts).set({ archived }).where(eq(accounts.id, id));
  refresh();
}

export async function deleteAccount(id: number) {
  await requireAuth();
  await db.delete(accounts).where(eq(accounts.id, id));
  refresh();
}
