import type { CapacitorConfig } from "@capacitor/cli";

// iOS 앱은 배포된 웹을 그대로 띄우는 셸. 웹을 배포하면 앱도 바로 바뀐다
// 배포 전 확인: CAP_SERVER_URL=http://localhost:3000 pnpm ios:sync (끝나면 그냥 pnpm ios:sync로 되돌리기)
const serverUrl = process.env.CAP_SERVER_URL ?? "https://geozy-nine.vercel.app";

const config: CapacitorConfig = {
  appId: "com.rhkrqkq.geozy",
  appName: "geozy",
  webDir: "ios-www", // 서버에 접속하지 못할 때만 쓰는 오프라인 안내 페이지
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http:"),
    errorPath: "offline.html",
  },
  plugins: {
    // 웹이 그려지면 NativeSplash가 숨긴다. 숨기지 못해도 이 시간 뒤엔 자동으로 사라짐
    SplashScreen: { launchShowDuration: 8000, launchAutoHide: true, launchFadeOutDuration: 200 },
  },
  ios: {
    contentInset: "never", // safe-area는 웹이 env(safe-area-inset-*)로 처리
    backgroundColor: "#f6f7f9",
    appendUserAgent: "geozy-ios",
  },
};

export default config;
