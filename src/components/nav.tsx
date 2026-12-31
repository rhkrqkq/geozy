"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 24x24 stroke 아이콘 path
const LINKS = [
  { href: "/", label: "대시보드", icon: "M3 3v18h18M7 15l4-4 3 3 5-6" },
  { href: "/entry", label: "잔액 입력", icon: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" },
  { href: "/report", label: "리포트", icon: "M6 20V10M12 20V4M18 20v-7" },
  { href: "/accounts", label: "계좌", icon: "M3 7h18v12H3zM3 11h18M7 15h3" },
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:pb-0 sm:backdrop-blur-none"
    >
      <ul className="mx-auto flex max-w-3xl sm:gap-1">
        {LINKS.map(({ href, label, icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1 sm:flex-none">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-medium sm:flex-row sm:gap-1.5 sm:rounded-lg sm:px-3 sm:py-1.5 sm:text-sm ${
                  active ? "text-accent sm:bg-surface" : "text-muted hover:text-text"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={active ? 2.2 : 1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                  className="size-6 sm:size-4"
                >
                  <path d={icon} />
                </svg>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
