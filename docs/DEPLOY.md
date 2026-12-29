# Vercel 배포 (휴대폰에서 사용하기)

로컬은 `data/geozy.db` 파일을 쓰지만 Vercel 서버에는 파일을 저장할 수 없으므로 DB를 **Turso**(SQLite 호환, 무료)로 옮긴다.

## 1. Turso DB 만들기
```bash
brew install tursodatabase/tap/turso
turso auth signup            # 또는 turso auth login
turso db create geozy --location nrt   # 도쿄 리전
turso db show geozy --url              # → DATABASE_URL (libsql://...)
turso db tokens create geozy           # → DATABASE_AUTH_TOKEN
```

## 2. 운영 DB에 스키마 적용
```bash
DATABASE_URL=libsql://... DATABASE_AUTH_TOKEN=... pnpm db:migrate
```
> 스키마를 바꿀 때마다(`pnpm db:generate` 후) 배포 전에 이 명령을 다시 실행한다.

(선택) 로컬 기록을 옮기려면:
```bash
sqlite3 data/geozy.db .dump | grep '^INSERT INTO \(accounts\|balances\)' > dump.sql
turso db shell geozy < dump.sql
```

## 3. Vercel 프로젝트 연결
1. https://vercel.com/new 에서 GitHub `rhkrqkq/geozy` Import
2. **Settings → Git → Production Branch** 를 `main` 으로 (기본 브랜치가 develop이라 꼭 확인)
3. **Settings → Environment Variables** (Production)

   | 이름 | 값 |
   |---|---|
   | `DATABASE_URL` | `libsql://geozy-....turso.io` |
   | `DATABASE_AUTH_TOKEN` | Turso 토큰 |
   | `AUTH_SECRET` | `openssl rand -hex 32` 결과 (로컬과 다르게) |
   | `SIGNUP_CODE` | (선택) 회원가입 초대 코드. 비우면 누구나 가입 가능 |

   > Preview 배포에도 같은 DB를 쓰면 develop 테스트 데이터가 실제 기록에 섞이므로, Preview에는 환경변수를 넣지 않거나 별도 Turso DB를 쓴다.

4. `develop` → `main` PR 머지 → 자동 배포

## 비밀번호를 잊었을 때
```bash
DATABASE_URL=libsql://... DATABASE_AUTH_TOKEN=... node scripts/set-password.mjs <아이디> <새 비밀번호>
```

## 4. 휴대폰 홈 화면에 추가
- iPhone Safari: 공유 → **홈 화면에 추가**
- Android Chrome: ⋮ → **홈 화면에 추가**

앱처럼 전체 화면으로 열린다.
