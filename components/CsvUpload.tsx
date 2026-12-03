"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseContactsCsv } from "@/lib/utils";

interface Preview {
  summary: { total: number; new: number; duplicate: number; invalid: number; suppressed: number };
  preview: Array<{ email: string | null; company: string; verdict: string; reason?: string }>;
}

export default function CsvUpload() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Array<{ email: string | null; company: string; phone: string; region: string }>>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg("");
    setPreview(null);
    const text = await file.text();
    const parsed = parseContactsCsv(text);
    if (parsed.length === 0) {
      setMsg("Không đọc được dòng nào — kiểm tra file có cột email (email, Email, E-mail…).");
      return;
    }
    setRows(parsed);
    setBusy(true);
    const res = await fetch("/api/contacts/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: parsed, dryRun: true }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error ?? "Xem trước thất bại.");
      return;
    }
    setPreview(data);
  }

  async function doImport() {
    setBusy(true);
    const res = await fetch("/api/contacts/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows, dryRun: false }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error ?? "Import thất bại.");
      return;
    }
    setMsg(`✅ Đã import ${data.imported} liên hệ mới (trùng ${data.summary.duplicate}, sai ${data.summary.invalid}, bị chặn ${data.summary.suppressed} đã bỏ qua).`);
    setPreview(null);
    setRows([]);
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  return (
    <div className="rounded-lg bg-white p-4 shadow">
      <h2 className="mb-2 font-semibold">Tải lên danh sách CSV</h2>
      <p className="mb-3 text-sm text-slate-500">
        File CSV cần có cột <b>email</b> (bắt buộc) và có thể có <b>company/tên, phone, region/khu vực</b>.
        App tự chuẩn hoá email (chữ thường, bỏ khoảng trắng), loại trùng và loại email bị chặn.
        File mẫu: <a href="/sample-contacts.csv" className="text-[#0876ce] underline">sample-contacts.csv</a>
      </p>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        onChange={onFile}
        className="text-sm"
      />
      {busy && <p className="mt-2 text-sm text-slate-500">Đang xử lý…</p>}
      {preview && (
        <div className="mt-3 text-sm">
          <p>
            Tổng {preview.summary.total} dòng:{" "}
            <b className="text-green-700">mới {preview.summary.new}</b> · trùng{" "}
            {preview.summary.duplicate} · sai định dạng {preview.summary.invalid} · bị chặn{" "}
            {preview.summary.suppressed}
          </p>
          <ul className="mt-2 max-h-48 space-y-1 overflow-auto">
            {preview.preview.slice(0, 30).map((r, i) => (
              <li key={i} className="border-b border-slate-100 py-1">
                {r.email ?? "(không có email)"} — {r.company} —{" "}
                <span
                  className={
                    r.verdict === "new"
                      ? "text-green-700"
                      : r.verdict === "duplicate"
                        ? "text-amber-700"
                        : "text-red-600"
                  }
                >
                  {r.verdict === "new" ? "Mới" : r.reason ?? r.verdict}
                </span>
              </li>
            ))}
          </ul>
          {preview.summary.new > 0 && (
            <button
              onClick={doImport}
              disabled={busy}
              className="mt-3 rounded bg-[#0876ce] px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              ✅ Import {preview.summary.new} liên hệ mới
            </button>
          )}
        </div>
      )}
      {msg && <p className="mt-3 text-sm text-slate-600">{msg}</p>}
    </div>
  );
}
