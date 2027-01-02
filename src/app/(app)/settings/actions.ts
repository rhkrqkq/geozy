"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getUserId } from "@/lib/session";

export type PasswordState = { ok: boolean; text: string } | null;

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const userId = await getUserId();
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) return { ok: false, text: "새 비밀번호는 8자 이상이어야 합니다." };
  if (password !== confirm) return { ok: false, text: "새 비밀번호 확인이 일치하지 않습니다." };

  const user = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { passwordHash: true } });
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    return { ok: false, text: "현재 비밀번호가 올바르지 않습니다." };
  }
  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, userId));
  return { ok: true, text: "비밀번호를 바꿨어요." };
}
