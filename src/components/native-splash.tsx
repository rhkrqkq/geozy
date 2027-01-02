"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";

// iOS 앱에서 웹이 처음 그려지면 로딩 화면(아이콘 + geozy)을 닫는다. 브라우저에선 아무것도 안 함
export function NativeSplash() {
  useEffect(() => {
    if (Capacitor.isNativePlatform()) void SplashScreen.hide();
  }, []);
  return null;
}
