import type { Metadata, Viewport } from "next";
import { NativeSplash } from "@/components/native-splash";
import "./globals.css";

export const metadata: Metadata = {
  title: "geozy",
  description: "개인 자산 포트폴리오",
  appleWebApp: { capable: true, title: "geozy", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // iOS 앱·홈 화면 앱에서 env(safe-area-inset-*) 값을 받기 위해
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d12" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // WebKit(iOS 앱)이 <html>에 --device-posture 등 style을 주입해 생기는 hydration 경고 무시
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        <NativeSplash />
        {children}
      </body>
    </html>
  );
}
