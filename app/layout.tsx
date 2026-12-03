import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "ESIMBA Mailer — Gửi email đối tác",
  description: "Webapp gửi email mời đối tác ESIMBA qua Resend API",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const loggedIn = await verifySessionToken(token);
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-800">
        {loggedIn && (
          <header className="bg-[#0876ce] text-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
              <Link href="/" className="text-lg font-bold">
                ✈️ ESIMBA Mailer
              </Link>
              <nav className="flex flex-wrap gap-1 text-sm">
                <Link href="/" className="rounded px-3 py-1.5 hover:bg-white/20">
                  Dashboard
                </Link>
                <Link href="/contacts" className="rounded px-3 py-1.5 hover:bg-white/20">
                  Liên hệ
                </Link>
                <Link href="/templates" className="rounded px-3 py-1.5 hover:bg-white/20">
                  Mẫu email
                </Link>
                <Link href="/campaigns" className="rounded px-3 py-1.5 hover:bg-white/20">
                  Chiến dịch
                </Link>
              </nav>
              <form action="/api/auth/logout" method="post" className="ml-auto">
                <button
                  type="submit"
                  className="rounded border border-white/50 px-3 py-1.5 text-sm hover:bg-white/20"
                >
                  Đăng xuất
                </button>
              </form>
            </div>
          </header>
        )}
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-8 text-center text-xs text-slate-400">
          ESIMBA Travel — esimba.online · Gửi qua Resend · Dữ liệu lưu trên Turso
        </footer>
      </body>
    </html>
  );
}
