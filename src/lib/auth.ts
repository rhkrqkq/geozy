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

export async function createSessionToken(): Promise<string> {
  const expiresAt = String(Date.now() + SESSION_MAX_AGE * 1000);
  return `${expiresAt}.${await hmac(expiresAt)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [expiresAt, sig] = token.split(".");
  if (!expiresAt || !sig || Number(expiresAt) < Date.now()) return false;
  return safeEqual(sig, await hmac(expiresAt));
}

export async function checkPassword(input: string): Promise<boolean> {
  const password = process.env.APP_PASSWORD;
  if (!password) throw new Error("APP_PASSWORD 환경변수가 없습니다.");
  // 길이 차이로 인한 정보 노출을 막기 위해 해시끼리 비교
  return safeEqual(await hmac(`pw:${input}`), await hmac(`pw:${password}`));
}
