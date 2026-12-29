import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

// 로그인한 사용자 ID. proxy를 우회한 요청도 막기 위해 페이지·Server Action마다 다시 확인
export async function getUserId(): Promise<number> {
  await connection(); // 세션 만료 확인(Date.now)을 요청 시점에 하도록
  const userId = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (userId === null) redirect("/login");
  return userId;
}
