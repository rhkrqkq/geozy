// proxy와 서버 코드에서 함께 쓰므로 Web Crypto만 사용
export const SESSION_COOKIE = "geozy_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일

const encoder = new TextEncoder();

async function hmac(value: string): Promise<string> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET 환경변수가 없습니다.");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Buffer.from(sig).toString("base64url");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// 토큰 형식: <userId>.<만료시각>.<서명>
export async function createSessionToken(userId: number): Promise<string> {
  const payload = `${userId}.${Date.now() + SESSION_MAX_AGE * 1000}`;
  return `${payload}.${await hmac(payload)}`;
}

// 유효하면 userId, 아니면 null
export async function verifySessionToken(token: string | undefined): Promise<number | null> {
  if (!token) return null;
  const [userId, expiresAt, sig] = token.split(".");
  if (!userId || !expiresAt || !sig || Number(expiresAt) < Date.now()) return null;
  if (!safeEqual(sig, await hmac(`${userId}.${expiresAt}`))) return null;
  return Number(userId);
}
