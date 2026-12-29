import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

// Server Action에서 호출. proxy를 우회한 요청도 막기 위한 이중 확인
export async function requireAuth() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) throw new Error("인증이 필요합니다.");
}
