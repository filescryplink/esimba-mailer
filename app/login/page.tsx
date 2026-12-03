import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#054a8a] via-[#0876ce] to-[#5db4ec] px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="card p-7 shadow-[0_20px_50px_rgba(5,74,138,0.35)] sm:p-8">
          <div className="mb-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0876ce] to-[#054a8a] text-2xl font-bold text-white shadow-md">
              E
            </span>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
              ESIMBA Mailer
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Đăng nhập quản trị để gửi email mời đối tác.
            </p>
          </div>
          <LoginForm />
        </div>
        <p className="mt-5 text-center text-xs text-white/80">
          ESIMBA Travel — esimba.online · Gửi qua Resend
        </p>
      </div>
    </div>
  );
}
