// 사용자 아이디·비밀번호 설정 (비밀번호 분실, 기존 owner 계정 이전용)
// 사용법: node scripts/set-password.mjs <현재 아이디> <새 비밀번호> [새 아이디]
// 운영 DB: DATABASE_URL=libsql://... DATABASE_AUTH_TOKEN=... node scripts/set-password.mjs ...
import { randomBytes, scryptSync } from "node:crypto";
import { createClient } from "@libsql/client";

try {
  process.loadEnvFile(".env.local");
} catch {}

const [username, password, newUsername] = process.argv.slice(2);
if (!username || !password) {
  console.error("사용법: node scripts/set-password.mjs <현재 아이디> <새 비밀번호> [새 아이디]");
  process.exit(1);
}
if (password.length < 8) {
  console.error("비밀번호는 8자 이상이어야 합니다.");
  process.exit(1);
}

// src/lib/password.ts 와 같은 형식
const salt = randomBytes(16).toString("base64url");
const hash = `scrypt$${salt}$${scryptSync(password, salt, 64).toString("base64url")}`;

const db = createClient({
  url: process.env.DATABASE_URL ?? "file:data/geozy.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});
const result = await db.execute({
  sql: "UPDATE users SET password_hash = ?, username = ? WHERE username = ?",
  args: [hash, (newUsername ?? username).toLowerCase(), username.toLowerCase()],
});
console.log(result.rowsAffected ? "변경했습니다." : `'${username}' 사용자가 없습니다.`);
