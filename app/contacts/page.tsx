import Link from "next/link";
import { ensureMigrated, getDb } from "@/lib/db/client";
import CsvUpload from "@/components/CsvUpload";
import ManualAddForm from "@/components/ManualAddForm";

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
      <h1 className="text-2xl font-bold">Liên hệ ({totalN})</h1>
      <CsvUpload />
      <ManualAddForm />

      <form method="get" className="flex flex-wrap gap-2">
        <select
          name="status"
          defaultValue={status}
          className="rounded border border-slate-300 px-3 py-2"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <input
          name="q"
          defaultValue={q}
          placeholder="Tìm email / công ty / khu vực…"
          className="w-72 rounded border border-slate-300 px-3 py-2"
        />
        <button className="rounded bg-slate-700 px-4 py-2 text-white">Lọc</button>
        <Link
          href={sp.showSuppressed === "1" ? "/contacts" : "/contacts?showSuppressed=1"}
          className="rounded border border-slate-300 bg-white px-4 py-2"
        >
          {sp.showSuppressed === "1" ? "Ẩn danh sách chặn" : "Xem danh sách chặn (không bao giờ gửi lại)"}
        </Link>
      </form>

      {sp.showSuppressed === "1" && (
        <div className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 font-semibold">Danh sách chặn ({suppressions.length})</h2>
          {suppressions.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có email nào bị chặn.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {suppressions.map((s) => (
                <li key={String(s.id)} className="border-b border-slate-100 py-1">
                  {String(s.email)} — {String(s.reason)}
                  {s.detail ? <span className="text-slate-500"> · {String(s.detail)}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg bg-white shadow">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-100 text-left">
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Công ty</th>
              <th className="px-3 py-2">Khu vực</th>
              <th className="px-3 py-2">Trạng thái</th>
              <th className="px-3 py-2">Đã gửi</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={String(c.id)} className="border-b border-slate-100">
                <td className="px-3 py-2 text-slate-400">{String(c.id)}</td>
                <td className="px-3 py-2">{String(c.email)}</td>
                <td className="px-3 py-2">{String(c.company ?? "")}</td>
                <td className="px-3 py-2">{String(c.region ?? "")}</td>
                <td className="px-3 py-2">{STATUS_LABEL[String(c.status)] ?? String(c.status)}</td>
                <td className="px-3 py-2 text-slate-500">{String(c.sent_at ?? "")}</td>
              </tr>
            ))}
            {contacts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                  Không có liên hệ nào khớp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex gap-2 text-sm">
          {page > 1 && (
            <Link href={qs({ page: String(page - 1) })} className="rounded border bg-white px-3 py-1.5">
              ← Trang trước
            </Link>
          )}
          <span className="px-2 py-1.5 text-slate-500">
            Trang {page}/{pages}
          </span>
          {page < pages && (
            <Link href={qs({ page: String(page + 1) })} className="rounded border bg-white px-3 py-1.5">
              Trang sau →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
