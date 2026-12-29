"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

const USERNAME_RE = /^[a-z0-9_]{4,20}$/;

// 실패 시 폼이 초기화되므로 입력한 아이디를 돌려줘 다시 채운다
export type AuthState = { error: string; username: string } | null;

async function startSession(userId: number, next: FormDataEntryValue | null) {
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
  const to = String(next ?? "/");
  redirect(to.startsWith("/") && !to.startsWith("//") ? to : "/");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await db.query.users.findFirst({ where: eq(users.username, username) });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "아이디 또는 비밀번호가 올바르지 않습니다.", username };
  }
  await startSession(user.id, formData.get("next"));
  return null;
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const code = String(formData.get("code") ?? "");

  const signupCode = process.env.SIGNUP_CODE;
  if (signupCode && code !== signupCode) return { error: "초대 코드가 올바르지 않습니다.", username };
  if (!USERNAME_RE.test(username)) return { error: "아이디는 영문 소문자·숫자·_ 4~20자로 입력하세요.", username };
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 합니다.", username };
  if (password !== confirm) return { error: "비밀번호 확인이 일치하지 않습니다.", username };

  const [created] = await db
    .insert(users)
    .values({ username, passwordHash: await hashPassword(password) })
    .onConflictDoNothing()
    .returning({ id: users.id });
  if (!created) return { error: "이미 사용 중인 아이디입니다.", username };

  await startSession(created.id, "/accounts");
  return null;
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
