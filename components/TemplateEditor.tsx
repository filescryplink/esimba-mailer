"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Template {
  id: number;
  slug: string;
  name: string;
  subject: string;
  html_body: string;
  text_body: string;
  rotation_order: number;
  is_active: number;
}

export default function TemplateEditor({ template }: { template: Template }) {
  const [open, setOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [subject, setSubject] = useState(template.subject);
  const [html, setHtml] = useState(template.html_body);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const router = useRouter();

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    const res = await fetch(`/api/templates/${template.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg(`❌ ${data.error ?? "Lưu thất bại."}`);
      return false;
    }
    setMsg("✅ Đã lưu.");
    router.refresh();
    return true;
  }

  return (
    <div className="rounded-lg bg-white p-4 shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">
            {template.rotation_order}. {template.name}{" "}
            <span className="text-xs font-normal text-slate-400">({template.slug})</span>
          </h2>
          <p className="text-sm text-slate-500">Tiêu đề: {template.subject}</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={template.is_active === 1}
              disabled={busy}
              onChange={(e) => patch({ is_active: e.target.checked ? 1 : 0 })}
            />
            Active (dùng trong vòng xoay)
          </label>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="rounded border border-slate-300 px-3 py-1.5 text-sm"
          >
            {showPreview ? "Ẩn xem trước" : "Xem trước"}
          </button>
          <button
            onClick={() => setOpen(!open)}
            className="rounded bg-slate-700 px-3 py-1.5 text-sm text-white"
          >
            {open ? "Đóng" : "Sửa"}
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="mt-3 rounded border border-slate-200 p-3">
          <div dangerouslySetInnerHTML={{ __html: template.html_body }} />
        </div>
      )}

      {open && (
        <div className="mt-3 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Tiêu đề</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Nội dung HTML</label>
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              rows={12}
              className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                const ok = await patch({
                  subject,
                  html_body: html,
                  text_body: html
                    .replace(/<br\s*\/?>/gi, "\n")
                    .replace(/<\/(p|div|li)>/gi, "\n")
                    .replace(/<[^>]+>/g, "")
                    .replace(/\n\s*\n+/g, "\n\n")
                    .trim(),
                });
                if (ok) setOpen(false);
              }}
              disabled={busy}
              className="rounded bg-[#0876ce] px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              Lưu thay đổi
            </button>
          </div>
          {msg && <p className="text-sm text-slate-600">{msg}</p>}
          <p className="text-xs text-slate-500">
            Lưu ý: đừng ghi % hoa hồng cố định và đừng ghi “eSIM đầu tiên miễn phí” — chỉ giữ
            đúng nội dung Lee đã duyệt.
          </p>
        </div>
      )}
    </div>
  );
}
