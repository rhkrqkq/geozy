# iOS 앱 (내 iPhone에 설치)

`ios/`는 배포된 웹(https://geozy-nine.vercel.app)을 띄우는 [Capacitor](https://capacitorjs.com) 셸이다.
화면과 기능은 전부 웹이므로 **`main`에 배포하면 앱에도 바로 반영**되고, 앱을 다시 설치할 필요가 없다.

| 파일 | 역할 |
|---|---|
| `capacitor.config.ts` | 앱 ID(`com.rhkrqkq.geozy`), 접속할 서버 주소 |
| `ios-www/offline.html` | 서버에 접속하지 못할 때 보여주는 안내 페이지 |
| `ios/App/App/Assets.xcassets` | 앱 아이콘 · 스플래시(라이트/다크) |

## 준비물
- Xcode
- Node 24 이상 (Capacitor CLI 요구 사항) — `nvm use 24`
- Apple ID (무료 계정도 가능)

## 설치
```bash
pnpm install
pnpm ios:sync    # capacitor.config.ts·ios-www 변경을 ios/ 에 반영
pnpm ios:open    # Xcode 열기
```

1. iPhone을 USB로 Mac에 연결하고 iPhone에서 **설정 → 개인정보 보호 및 보안 → 개발자 모드**를 켠다
2. Xcode 왼쪽에서 **App** 프로젝트 → **Signing & Capabilities** → **Team**에서 내 Apple ID 선택
   - 처음이면 Xcode → Settings → Accounts에서 Apple ID 추가
   - "bundle identifier를 쓸 수 없다"는 오류가 나면 Bundle Identifier를 `com.<내아이디>.geozy`처럼 바꾼다
3. 상단 실행 대상에서 내 iPhone을 고르고 ▶︎ 실행
4. 처음 실행하면 iPhone에서 **설정 → 일반 → VPN 및 기기 관리**에서 내 개발자 앱을 신뢰한다

> 무료 Apple ID로 설치한 앱은 **7일 뒤 실행되지 않는다**. 그때 3번만 다시 하면 된다(기록은 서버에 있으므로 그대로).
> 유료 Apple Developer Program($99/년)이면 1년 유지되고 TestFlight도 쓸 수 있다.

## 수정할 때
- 웹 화면·기능: 평소처럼 웹을 고쳐 배포 → 앱은 다시 열기만 하면 된다
- `capacitor.config.ts`, `ios-www/`, 아이콘, 권한 문구(`ios/App/App/Info.plist`): `pnpm ios:sync` 후 Xcode에서 다시 실행
- 운영 주소가 바뀌면 `capacitor.config.ts`의 `server.url`과 `ios-www/*.html`의 주소를 함께 바꾼다

## 배포 전에 앱에서 확인하기
```bash
pnpm dev
CAP_SERVER_URL=http://localhost:3000 pnpm ios:sync   # 앱이 로컬 서버를 띄움
# Xcode에서 시뮬레이터로 실행해 확인
pnpm ios:sync                                        # 끝나면 반드시 운영 주소로 되돌리기
```
