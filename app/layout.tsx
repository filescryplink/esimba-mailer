import type { Metadata } from "next";
import { cookies } from "next/headers";
import { COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";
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

  if (!loggedIn) {
    // Trang đăng nhập tự lo toàn màn hình (nền gradient riêng).
    return (
      <html lang="vi">
        <body className="min-h-screen bg-[#f2f6fa] text-slate-800">{children}</body>
      </html>
    );
  }

  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#f2f6fa] text-slate-800">
        <div className="min-h-screen lg:flex">
          <Sidebar />
          <div className="min-w-0 flex-1">
            <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
              {children}
            </main>
            <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-center text-xs text-slate-400 sm:px-6">
              ESIMBA Travel — esimba.online · Gửi qua Resend · Dữ liệu lưu trên Turso
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
