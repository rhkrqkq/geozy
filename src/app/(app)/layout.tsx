import { Nav } from "@/components/nav";
import { logout } from "../login/actions";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 sm:pb-10">
      <header className="flex items-center justify-between py-4">
        <span className="text-lg font-bold">geozy</span>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <Nav />
          </div>
          <form action={logout}>
            <button className="text-sm text-muted">로그아웃</button>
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
