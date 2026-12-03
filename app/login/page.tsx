const ERROR_MESSAGES: Record<string, string> = {
  denied: "Bạn đã từ chối đăng nhập Google.",
  state: "Phiên đăng nhập đã hết hạn, vui lòng thử lại.",
  missing: "Thiếu thông tin đăng nhập, vui lòng thử lại.",
  token: "Không đổi được mã đăng nhập Google, vui lòng thử lại.",
  userinfo: "Không lấy được thông tin tài khoản Google.",
  unverified: "Tài khoản Google chưa xác minh email.",
  not_allowed:
    "Tài khoản này không được phép truy cập. Chỉ breaths.bale@gmail.com mới đăng nhập được.",
  config: "Chưa cấu hình đăng nhập Google trên server.",
};

/* Icon SVG outline (stroke) dùng riêng cho trang đăng nhập */
function StrokeIcon({
  d,
  className = "h-5 w-5",
}: {
  d: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const TRUST_POINTS = [
  {
    icon: "M12 22s8-3.6 8-10V5.5L12 2 4 5.5V12c0 6.4 8 10 8 10Zm-2.8-8.5 2 2 4-4.5",
    title: "Đăng nhập an toàn bằng Google",
  },
  {
    icon: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z",
    title: "Chỉ tài khoản được phép mới vào được",
  },
  {
    icon: "M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    title: "Không cần nhớ thêm mật khẩu",
  },
];

function GlobeMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3Z" />
    </svg>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const errorMessage = error
    ? ERROR_MESSAGES[error] ?? "Đăng nhập thất bại, vui lòng thử lại."
    : null;

  return (
    <div className="min-h-screen bg-[#f2f6fa] lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ---------- Panel thương hiệu ---------- */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#04386b] via-[#0876ce] to-[#054a8a] px-6 py-10 sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:p-12">
        {/* Họa tiết trang trí (CSS thuần) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.13)_1px,transparent_1px)] opacity-40 [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_30%_20%,black,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-[#5db4ec]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none absolute top-1/2 -left-24 h-64 w-64 rounded-full bg-white/10 blur-3xl [animation-delay:3s]"
        />
        <GlobeMark className="pointer-events-none absolute -right-14 -bottom-16 h-80 w-80 text-white opacity-[0.12]" />

        {/* Logo + tên thương hiệu */}
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white ring-1 ring-white/30 backdrop-blur-sm">
              <GlobeMark className="h-7 w-7" />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              ESIMBA <span className="font-light text-blue-100">Mailer</span>
            </span>
          </div>

          <h2 className="mt-10 max-w-md text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-4xl lg:mt-16">
            eSIM du lịch quốc tế
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100/90">
            Gửi email mời đối tác ESIMBA tới các công ty du lịch — nhanh, gọn và
            đúng đối tượng.
          </p>

          {/* Điểm tin cậy (chỉ hiện trên desktop) */}
          <ul className="mt-10 hidden space-y-4 lg:block">
            {TRUST_POINTS.map((point) => (
              <li key={point.title} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/25">
                  <StrokeIcon d={point.icon} className="h-4.5 w-4.5" />
                </span>
                <span className="text-sm font-medium text-blue-50">
                  {point.title}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Số liệu nhanh (chỉ hiện trên desktop) */}
        <div className="relative mt-12 hidden lg:block">
          <div className="flex divide-x divide-white/15 rounded-2xl bg-white/[0.07] py-4 ring-1 ring-white/15 backdrop-blur-sm">
            {[
              ["90", "email / ngày"],
              ["5", "mẫu thư đối tác"],
              ["08:00", "gửi tự động"],
            ].map(([value, label]) => (
              <div key={label} className="flex-1 px-4 text-center">
                <p className="text-lg leading-none font-bold text-white tabular-nums">
                  {value}
                </p>
                <p className="mt-1.5 text-[11px] font-medium tracking-wide text-blue-200/80 uppercase">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Panel đăng nhập ---------- */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:py-12">
        <div className="w-full max-w-md">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_60px_-16px_rgba(5,74,138,0.28)]">
            <div className="h-1.5 bg-gradient-to-r from-[#054a8a] via-[#0876ce] to-[#5db4ec]" />
            <div className="p-7 sm:p-8">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0876ce] to-[#054a8a] text-white shadow-md">
                  <GlobeMark className="h-6 w-6" />
                </span>
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    ESIMBA Mailer
                  </h1>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Đăng nhập quản trị để gửi email mời đối tác.
                  </p>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3"
                >
                  <StrokeIcon
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-500"
                  />
                  <p className="text-sm leading-snug font-medium text-red-700">
                    {errorMessage}
                  </p>
                </div>
              )}

              <a
                href="/api/auth/google"
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-px hover:border-slate-400 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ce] focus-visible:ring-offset-2 active:translate-y-0"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Đăng nhập bằng Google
              </a>

              <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                <StrokeIcon
                  d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z"
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                />
                Chỉ tài khoản breaths.bale@gmail.com được phép truy cập.
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            ESIMBA Travel — esimba.online · Gửi qua Resend
          </p>
        </div>
      </main>
    </div>
  );
}
