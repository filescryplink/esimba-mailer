import { ensureMigrated, getDb } from "@/lib/db/client";
import TemplateEditor from "@/components/TemplateEditor";
import { PageHeader } from "@/components/ui";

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
    <div className="space-y-5">
      <PageHeader
        title="Mẫu email"
        sub={
          <>
            5 mẫu đã duyệt, xoay theo thứ tự{" "}
            <b className="text-slate-700">1 → 2 → 4 → 5 → 6</b> (không có mẫu 03 — Lee
            đã xoá). Tắt “Active” để bỏ 1 mẫu khỏi vòng xoay mà không cần xoá.
          </>
        }
        actions={
          <span className="badge badge-blue px-3 py-1 text-[13px]">
            {templates.length} mẫu
          </span>
        }
      />
      {templates.map((t) => (
        <TemplateEditor key={t.id} template={t} />
      ))}
      {templates.length === 0 && (
        <div className="card p-8 text-center">
          <p className="text-sm text-slate-500">
            Chưa có mẫu nào — mẫu sẽ tự seed khi app kết nối Turso lần đầu.
          </p>
        </div>
      )}
    </div>
  );
}
