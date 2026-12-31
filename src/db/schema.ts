import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// 컬럼에 CHECK 제약이 없어 값만 추가하면 됨. 기존 값(cash/savings/invest/other)은 바꾸지 말 것
export const ACCOUNT_TYPES = [
  "cash",
  "parking",
  "savings",
  "invest",
  "fund",
  "crypto",
  "deposit",
  "other",
  "loan",
] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(), // 소문자로 저장
  passwordHash: text("password_hash").notNull(),
  goalAmount: integer("goal_amount"), // 목표 순자산(원). 없으면 null
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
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
    // 투자 계좌의 누적 투자 원금. 수익률 계산용이며 입력하지 않으면 null
    principal: integer("principal"),
  },
  (t) => [uniqueIndex("balances_account_date").on(t.accountId, t.date)],
);

export type User = typeof users.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type Balance = typeof balances.$inferSelect;
