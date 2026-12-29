import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, balances } from "@/db/schema";

export function getAccounts({ includeArchived = false } = {}) {
  return db.query.accounts.findMany({
    where: includeArchived ? undefined : eq(accounts.archived, false),
    orderBy: [asc(accounts.archived), asc(accounts.sortOrder), asc(accounts.id)],
  });
}

export function getAllBalances() {
  return db.select().from(balances).orderBy(asc(balances.date));
}

export async function getRecordedDates(limit = 30): Promise<string[]> {
  const rows = await db
    .selectDistinct({ date: balances.date })
    .from(balances)
    .orderBy(desc(balances.date))
    .limit(limit);
  return rows.map((r) => r.date);
}
