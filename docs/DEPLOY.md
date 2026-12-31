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

4. **Preview**(PR 미리보기)용 환경변수는 실제 기록과 섞이지 않게 별도 Turso DB로 넣는다.
   환경변수가 없으면 빌드가 로컬 파일 DB를 열려다 실패한다.

   ```bash
   turso db create geozy-preview --group default
   DATABASE_URL=$(turso db show geozy-preview --url) \
   DATABASE_AUTH_TOKEN=$(turso db tokens create geozy-preview) pnpm db:migrate

   turso db show geozy-preview --url    | vercel env add DATABASE_URL --environment preview --sensitive
   turso db tokens create geozy-preview | vercel env add DATABASE_AUTH_TOKEN --environment preview --sensitive
   openssl rand -hex 32                 | vercel env add AUTH_SECRET --environment preview --sensitive
   ```

   스키마가 바뀌면 Production과 함께 Preview DB에도 `pnpm db:migrate`를 실행한다.

5. `develop` → `main` PR 머지 → 자동 배포

## 비밀번호를 잊었을 때
```bash
DATABASE_URL=libsql://... DATABASE_AUTH_TOKEN=... node scripts/set-password.mjs <아이디> <새 비밀번호>
```

## 4. 휴대폰 홈 화면에 추가
- iPhone Safari: 공유 → **홈 화면에 추가**
- Android Chrome: ⋮ → **홈 화면에 추가**

앱처럼 전체 화면으로 열린다.
