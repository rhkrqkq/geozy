# geozy

개인 자산 포트폴리오 관리 웹앱. 계좌별 잔액을 매일 수기로 입력하고, 기간별 총자산 추이를 그래프로 본다. 회원가입한 사용자마다 데이터가 분리된다.

## 기술 스택
- Next.js 16 (App Router) · TypeScript · Tailwind CSS 4
- Drizzle ORM + libSQL — 로컬은 SQLite 파일(`data/geozy.db`), 배포는 Turso
- Recharts

## 로컬 실행
```bash
pnpm install
cp .env.example .env.local   # AUTH_SECRET 입력
pnpm db:migrate              # data/geozy.db 생성
pnpm dev                     # http://localhost:3000
```

| 명령 | 설명 |
|---|---|
| `pnpm db:generate` | `src/db/schema.ts` 변경 후 마이그레이션 SQL 생성 |
| `pnpm db:migrate` | 마이그레이션 적용 |
| `pnpm db:studio` | DB 브라우저 |
| `node scripts/set-password.mjs <아이디> <새 비밀번호> [새 아이디]` | 비밀번호 재설정(이메일 인증이 없으므로) |

## 문서
- 개발 규약(브랜치·커밋·이슈): [docs/CONVENTION.md](docs/CONVENTION.md)
- Vercel 배포 · 휴대폰 홈 화면 추가: [docs/DEPLOY.md](docs/DEPLOY.md)
- iOS 앱 설치: [docs/IOS.md](docs/IOS.md)
