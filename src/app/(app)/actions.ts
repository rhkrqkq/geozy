"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getUserId } from "@/lib/session";

// null이면 목표 해제
export async function setGoal(amount: number | null) {
  const userId = await getUserId();
  if (amount !== null && !(Number.isSafeInteger(amount) && amount > 0)) throw new Error("목표 금액을 확인하세요.");
  await db.update(users).set({ goalAmount: amount }).where(eq(users.id, userId));
  refresh();
}
