import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const ACCOUNT_TYPES = ["cash", "savings", "invest", "other"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ACCOUNT_TYPES }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// 계좌별 하루 한 건. 금액은 원화 정수(증권계좌의 달러 자산도 원화 환산액으로 입력).
export const balances = sqliteTable(
  "balances",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    date: text("date").notNull(), // YYYY-MM-DD
    amount: integer("amount").notNull(),
  },
  (t) => [uniqueIndex("balances_account_date").on(t.accountId, t.date)],
);

export type Account = typeof accounts.$inferSelect;
export type Balance = typeof balances.$inferSelect;
