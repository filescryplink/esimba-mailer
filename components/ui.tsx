import type { ReactNode } from "react";

/* ---------- Huy hiệu trạng thái (pill) ---------- */

const STATUS_STYLE: Record<string, string> = {
  pending: "badge badge-amber",
  sent: "badge badge-green",
  delivered: "badge badge-green",
  bounced: "badge badge-red",
  complained: "badge badge-red",
  unsubscribed: "badge badge-slate",
  invalid: "badge badge-red",
  failed: "badge badge-red",
  draft: "badge badge-slate",
  active: "badge badge-green",
  paused: "badge badge-amber",
  done: "badge badge-blue",
};

const STATUS_DOT: Record<string, string> = {
  pending: "bg-amber-500",
  sent: "bg-emerald-500",
  delivered: "bg-emerald-500",
  bounced: "bg-red-500",
  complained: "bg-red-500",
  unsubscribed: "bg-slate-400",
  invalid: "bg-red-500",
  failed: "bg-red-500",
  draft: "bg-slate-400",
  active: "bg-emerald-500",
  paused: "bg-amber-500",
  done: "bg-[#0876ce]",
};

export function StatusPill({ status, label }: { status: string; label: string }) {
  return (
    <span className={STATUS_STYLE[status] ?? "badge badge-slate"}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status] ?? "bg-slate-400"}`} />
      {label}
    </span>
  );
}

/* ---------- Thanh tiến độ ---------- */

export function ProgressBar({
  pct,
  className = "",
}: {
  pct: number;
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, pct));
  return (
    <div
      className={`h-2.5 w-full overflow-hidden rounded-full bg-slate-200 ${className}`}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#0876ce] to-[#0755a0] transition-all duration-500"
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

/* ---------- Icon SVG (stroke, kiểu Heroicons outline) ---------- */

function Svg({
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

export const ICONS = {
  grid: "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z",
  users:
    "M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z",
  mail: "M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75",
  plane:
    "M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.269 20.875L6 12Zm0 0h7.5",
  clock:
    "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  check:
    "M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  alert:
    "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z",
  logout:
    "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m-3-3-3-3m0 0 3 3m-3-3H18",
  upload:
    "M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5",
  search:
    "m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z",
  play: "M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z",
  pause:
    "M15.75 5.25v13.5m-7.5-13.5v13.5",
};

export function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: keyof typeof ICONS;
  className?: string;
}) {
  return <Svg d={ICONS[name]} className={className} />;
}

/* ---------- Thẻ số liệu ---------- */

const ACCENT_CHIP: Record<string, string> = {
  blue: "bg-[#e8f2fb] text-[#0755a0]",
  amber: "bg-amber-100 text-amber-700",
  green: "bg-emerald-100 text-emerald-700",
  red: "bg-red-100 text-red-600",
};

export function StatCard({
  icon,
  label,
  value,
  sub,
  accent = "blue",
}: {
  icon: keyof typeof ICONS;
  label: string;
  value: number | string;
  sub?: string;
  accent?: keyof typeof ACCENT_CHIP;
}) {
  return (
    <div className="card card-hover p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${ACCENT_CHIP[accent]}`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

/* ---------- Tiêu đề trang ---------- */

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {sub && <p className="section-sub">{sub}</p>}
      </div>
      {actions}
    </div>
  );
}
