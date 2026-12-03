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
  const [ok, setOk] = useState(false);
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
      setOk(false);
      setMsg(data.error ?? "Lưu thất bại.");
      return false;
    }
    setOk(true);
    setMsg("Đã lưu.");
    router.refresh();
    return true;
  }

  const active = template.is_active === 1;

  return (
    <div className="card card-hover p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0876ce] to-[#054a8a] text-base font-bold text-white shadow-sm">
            {template.rotation_order}
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900">
              {template.name}{" "}
              <span className="text-xs font-normal text-slate-400">({template.slug})</span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Tiêu đề: <span className="text-slate-700">{template.subject}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {active ? (
                <span className="badge badge-green">Đang dùng trong vòng xoay</span>
              ) : (
                <span className="badge badge-slate">Tạm tắt khỏi vòng xoay</span>
              )}
              <span className="badge badge-blue">Thứ tự xoay: {template.rotation_order}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={active}
              disabled={busy}
              onChange={(e) => patch({ is_active: e.target.checked ? 1 : 0 })}
              className="h-4 w-4 accent-[#0876ce]"
            />
            Active (dùng trong vòng xoay)
          </label>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="btn btn-secondary btn-sm"
          >
            {showPreview ? "Ẩn xem trước" : "Xem trước"}
          </button>
          <button onClick={() => setOpen(!open)} className="btn btn-dark btn-sm">
            {open ? "Đóng" : "Sửa"}
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <div className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Xem trước email
          </div>
          <div className="bg-white p-4">
            <div dangerouslySetInnerHTML={{ __html: template.html_body }} />
          </div>
        </div>
      )}

      {open && (
        <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
          <div>
            <label htmlFor={`subject-${template.id}`} className="label">
              Tiêu đề
            </label>
            <input
              id={`subject-${template.id}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="input w-full"
            />
          </div>
          <div>
            <label htmlFor={`html-${template.id}`} className="label">
              Nội dung HTML
            </label>
            <textarea
              id={`html-${template.id}`}
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              rows={12}
              className="input w-full font-mono text-xs leading-relaxed"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
              className="btn btn-primary"
            >
              Lưu thay đổi
            </button>
            {msg && (
              <p
                className={`rounded-lg px-3 py-2 text-sm ${
                  ok
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {msg}
              </p>
            )}
          </div>
          <p className="rounded-lg bg-[#f0f6ff] px-3 py-2 text-xs leading-relaxed text-slate-500">
            Lưu ý: đừng ghi % hoa hồng cố định và đừng ghi “eSIM đầu tiên miễn phí” — chỉ giữ
            đúng nội dung Lee đã duyệt.
          </p>
        </div>
      )}
    </div>
  );
}
