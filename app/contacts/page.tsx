import Link from "next/link";
import { ensureMigrated, getDb } from "@/lib/db/client";
import CsvUpload from "@/components/CsvUpload";
import ManualAddForm from "@/components/ManualAddForm";
import { PageHeader, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

const STATUSES = ["", "pending", "sent", "delivered", "bounced", "complained", "unsubscribed", "invalid"];
const STATUS_LABEL: Record<string, string> = {
  "": "Tất cả",
  pending: "Chờ gửi",
  sent: "Đã gửi",
  delivered: "Đã nhận",
  bounced: "Bounce",
  complained: "Khiếu nại",
  unsubscribed: "Hủy đăng ký",
  invalid: "Không hợp lệ",
};

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string; showSuppressed?: string }>;
}) {
  await ensureMigrated();
  const db = getDb();
  const sp = await searchParams;
  const status = sp.status ?? "";
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page ?? "1"));
  const limit = 50;
  const offset = (page - 1) * limit;

  const where: string[] = [];
  const args: (string | number)[] = [];
  if (status) {
    where.push("status = ?");
    args.push(status);
  }
  if (q) {
    where.push("(LOWER(email) LIKE ? OR LOWER(company) LIKE ? OR LOWER(region) LIKE ?)");
    args.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { rows: contacts } = await db.execute({
    sql: `SELECT * FROM contacts ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  const total = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM contacts ${whereSql}`,
    args,
  });
  const totalN = Number(total.rows[0]?.n ?? 0);
  const pages = Math.max(1, Math.ceil(totalN / limit));

  const { rows: suppressions } =
    sp.showSuppressed === "1"
      ? await db.execute("SELECT * FROM suppressions ORDER BY created_at DESC LIMIT 200")
      : { rows: [] };

  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (q) p.set("q", q);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const s = p.toString();
    return s ? `/contacts?${s}` : "/contacts";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Liên hệ"
        sub={`${totalN.toLocaleString("vi-VN")} liên hệ trong danh sách`}
        actions={
          <span className="badge badge-blue px-3 py-1 text-[13px]">
            {totalN.toLocaleString("vi-VN")} liên hệ
          </span>
        }
      />

      <CsvUpload />
      <ManualAddForm />

      <form method="get" className="card flex flex-wrap items-end gap-2 p-4">
        <div>
          <label htmlFor="filter-status" className="label">
            Trạng thái
          </label>
          <select
            id="filter-status"
            name="status"
            defaultValue={status}
            className="input w-44"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-56 flex-1">
          <label htmlFor="filter-q" className="label">
            Tìm kiếm
          </label>
          <input
            id="filter-q"
            name="q"
            defaultValue={q}
            placeholder="Tìm email / công ty / khu vực…"
            className="input w-full"
          />
        </div>
        <button className="btn btn-dark">Lọc</button>
        <Link
          href={sp.showSuppressed === "1" ? "/contacts" : "/contacts?showSuppressed=1"}
          className="btn btn-secondary"
        >
          {sp.showSuppressed === "1" ? "Ẩn danh sách chặn" : "Xem danh sách chặn (không bao giờ gửi lại)"}
        </Link>
      </form>

      {sp.showSuppressed === "1" && (
        <div className="card p-5">
          <h2 className="section-title">Danh sách chặn ({suppressions.length})</h2>
          <p className="section-sub">
            Những email này sẽ không bao giờ được gửi lại.
          </p>
          {suppressions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Chưa có email nào bị chặn.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {suppressions.map((s) => (
                <li key={String(s.id)} className="py-2">
                  <span className="font-medium text-slate-800">{String(s.email)}</span>
                  <span className="text-slate-500"> — {String(s.reason)}</span>
                  {s.detail ? (
                    <span className="text-slate-400"> · {String(s.detail)}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="table-head sticky top-0">
            <tr>
              <th className="w-12">#</th>
              <th>Email</th>
              <th>Công ty</th>
              <th>Khu vực</th>
              <th>Trạng thái</th>
              <th>Đã gửi</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={String(c.id)} className="table-row">
                <td className="table-cell text-slate-400 tabular-nums">{String(c.id)}</td>
                <td className="table-cell font-medium text-slate-900">
                  {String(c.email)}
                </td>
                <td className="table-cell">{String(c.company ?? "")}</td>
                <td className="table-cell">{String(c.region ?? "")}</td>
                <td className="table-cell">
                  <StatusPill
                    status={String(c.status)}
                    label={STATUS_LABEL[String(c.status)] ?? String(c.status)}
                  />
                </td>
                <td className="table-cell text-slate-500 tabular-nums">
                  {String(c.sent_at ?? "")}
                </td>
              </tr>
            ))}
            {contacts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  Không có liên hệ nào khớp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center gap-2 text-sm">
          {page > 1 && (
            <Link href={qs({ page: String(page - 1) })} className="btn btn-secondary btn-sm">
              ← Trang trước
            </Link>
          )}
          <span className="rounded-lg bg-white px-3 py-1.5 text-slate-500 shadow-sm ring-1 ring-slate-200">
            Trang {page}/{pages}
          </span>
          {page < pages && (
            <Link href={qs({ page: String(page + 1) })} className="btn btn-secondary btn-sm">
              Trang sau →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
