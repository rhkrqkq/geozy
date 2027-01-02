import type { CapacitorConfig } from "@capacitor/cli";

// iOS 앱은 배포된 웹을 그대로 띄우는 셸. 웹을 배포하면 앱도 바로 바뀐다
const config: CapacitorConfig = {
  appId: "com.rhkrqkq.geozy",
  appName: "geozy",
  webDir: "ios-www", // 서버에 접속하지 못할 때만 쓰는 오프라인 안내 페이지
  server: {
    url: "https://geozy-nine.vercel.app",
    errorPath: "offline.html",
  },
  ios: {
    contentInset: "never", // safe-area는 웹이 env(safe-area-inset-*)로 처리
    backgroundColor: "#f6f7f9",
    appendUserAgent: "geozy-ios",
  },
};

export default config;
