import { ensureMigrated, getDb } from "@/lib/db/client";
import TemplateEditor from "@/components/TemplateEditor";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  await ensureMigrated();
  const db = getDb();
  const { rows } = await db.execute(
    "SELECT * FROM templates ORDER BY rotation_order ASC"
  );
  const templates = rows as unknown as Array<{
    id: number;
    slug: string;
    name: string;
    subject: string;
    html_body: string;
    text_body: string;
    rotation_order: number;
    is_active: number;
  }>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mẫu email</h1>
      <p className="text-sm text-slate-500">
        5 mẫu đã duyệt, xoay theo thứ tự 1 → 2 → 4 → 5 → 6 (không có mẫu 03 — Lee đã xoá).
        Tắt “Active” để bỏ 1 mẫu khỏi vòng xoay mà không cần xoá.
      </p>
      {templates.map((t) => (
        <TemplateEditor key={t.id} template={t} />
      ))}
      {templates.length === 0 && (
        <p className="text-sm text-slate-500">
          Chưa có mẫu nào — mẫu sẽ tự seed khi app kết nối Turso lần đầu.
        </p>
      )}
    </div>
  );
}
