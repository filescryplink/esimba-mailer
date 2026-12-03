"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type ICONS } from "@/components/ui";

const NAV: Array<{ href: string; label: string; icon: keyof typeof ICONS }> = [
  { href: "/", label: "Dashboard", icon: "grid" },
  { href: "/contacts", label: "Liên hệ", icon: "users" },
  { href: "/templates", label: "Mẫu email", icon: "mail" },
  { href: "/campaigns", label: "Chiến dịch", icon: "plane" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3 px-2 py-1">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0876ce] to-[#054a8a] text-lg font-bold text-white shadow-sm">
        E
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold text-slate-900">ESIMBA Mailer</span>
        <span className="block text-xs text-slate-500">Gửi email đối tác</span>
      </span>
    </Link>
  );
}

function NavLinks({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      className={
        mobile
          ? "flex gap-1 overflow-x-auto px-3 pb-2"
          : "flex flex-col gap-1 px-3"
      }
      aria-label="Điều hướng chính"
    >
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              mobile
                ? `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#e8f2fb] text-[#0755a0]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                : `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#e8f2fb] text-[#0755a0] shadow-[inset_3px_0_0_#0876ce]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
            }
          >
            <Icon name={item.icon} className="h-[18px] w-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function LogoutButton({ className = "" }: { className?: string }) {
  return (
    <form action="/api/auth/logout" method="post" className={className}>
      <button
        type="submit"
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
      >
        <Icon name="logout" className="h-[18px] w-[18px]" />
        Đăng xuất
      </button>
    </form>
  );
}

export default function Sidebar() {
  return (
    <>
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="px-4 pt-5 pb-4">
          <Brand />
        </div>
        <NavLinks />
        <div className="mt-auto border-t border-slate-100 p-3">
          <LogoutButton />
          <p className="mt-2 px-3 text-[11px] leading-relaxed text-slate-400">
            ESIMBA Travel — esimba.online
          </p>
        </div>
      </aside>

      {/* Thanh điều hướng mobile */}
      <div className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-3 pt-3 pb-1">
          <Brand />
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              aria-label="Đăng xuất"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
            >
              <Icon name="logout" className="h-5 w-5" />
            </button>
          </form>
        </div>
        <NavLinks mobile />
      </div>
    </>
  );
}
