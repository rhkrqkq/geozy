import Link from "next/link";
import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { getUsername } from "@/lib/queries";
import { getUserId } from "@/lib/session";
import { logout } from "../login/actions";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-10">
      <header className="sticky top-0 z-20 -mx-4 flex items-center justify-between bg-bg/90 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 backdrop-blur sm:py-4">
        <Link href="/" aria-label="geozy 대시보드로 이동" className="text-lg font-bold">
          geozy
        </Link>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block">
            <Nav />
          </div>
          <Suspense>
            <Username />
          </Suspense>
          <form action={logout}>
            <button className="rounded-lg px-2 py-1.5 text-sm text-muted hover:text-text">로그아웃</button>
          </form>
        </div>
      </header>
      <main>{children}</main>
      <div className="sm:hidden">
        <Nav />
      </div>
    </div>
  );
}

async function Username() {
  const username = await getUsername(await getUserId());
  return <span className="text-sm font-medium">{username}</span>;
}
