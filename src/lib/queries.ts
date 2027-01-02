import "server-only";
import { and, asc, desc, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/db";
import { accounts, balances, users } from "@/db/schema";

export async function getUsername(userId: number): Promise<string | null> {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { username: true } });
  return user?.username ?? null;
}

export async function getProfile(userId: number) {
  return db.query.users.findFirst({ where: eq(users.id, userId), columns: { username: true, createdAt: true } });
}

export async function getGoal(userId: number): Promise<number | null> {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { goalAmount: true } });
  return user?.goalAmount ?? null;
}

export function getAccounts(userId: number, { includeArchived = false } = {}) {
  return db.query.accounts.findMany({
    where: and(eq(accounts.userId, userId), includeArchived ? undefined : eq(accounts.archived, false)),
    orderBy: [asc(accounts.archived), asc(accounts.sortOrder), asc(accounts.id)],
  });
}

export function getAllBalances(userId: number) {
  return db
    .select(getTableColumns(balances))
    .from(balances)
    .innerJoin(accounts, eq(balances.accountId, accounts.id))
    .where(eq(accounts.userId, userId))
    .orderBy(asc(balances.date));
}

export async function getRecordedDates(userId: number, limit = 30): Promise<string[]> {
  const rows = await db
    .selectDistinct({ date: balances.date })
    .from(balances)
    .innerJoin(accounts, eq(balances.accountId, accounts.id))
    .where(eq(accounts.userId, userId))
    .orderBy(desc(balances.date))
    .limit(limit);
  return rows.map((r) => r.date);
}
