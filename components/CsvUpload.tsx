"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseContactsCsv } from "@/lib/utils";
import { Icon } from "@/components/ui";

interface Preview {
  summary: { total: number; new: number; duplicate: number; invalid: number; suppressed: number };
  preview: Array<{ email: string | null; company: string; verdict: string; reason?: string }>;
}

function verdictBadge(r: Preview["preview"][number]) {
  if (r.verdict === "new") return <span className="badge badge-green">Mới</span>;
  if (r.verdict === "duplicate") return <span className="badge badge-amber">Trùng</span>;
  return <span className="badge badge-red">{r.reason ?? r.verdict}</span>;
}

export default function CsvUpload() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<Array<{ email: string | null; company: string; phone: string; region: string }>>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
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
    setMsg(`Đã import ${data.imported} liên hệ mới (trùng ${data.summary.duplicate}, sai ${data.summary.invalid}, bị chặn ${data.summary.suppressed} đã bỏ qua).`);
    setPreview(null);
    setRows([]);
    setFileName("");
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="section-title">Tải lên danh sách CSV</h2>
      <p className="section-sub">
        File CSV cần có cột <b className="text-slate-700">email</b> (bắt buộc) và có thể
        có <b className="text-slate-700">company/tên, phone, region/khu vực</b>. App tự
        chuẩn hoá email (chữ thường, bỏ khoảng trắng), loại trùng và loại email bị chặn.
        File mẫu:{" "}
        <a href="/sample-contacts.csv" className="font-medium text-[#0876ce] hover:underline">
          sample-contacts.csv
        </a>
      </p>

      <div className="mt-4">
        <input
          ref={fileRef}
          id="csv-file"
          type="file"
          accept=".csv,text/csv"
          onChange={onFile}
          className="sr-only"
        />
        <label
          htmlFor="csv-file"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0876ce]/40 bg-[#f0f6ff]/60 px-4 py-8 text-center transition-colors hover:border-[#0876ce] hover:bg-[#f0f6ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0876ce]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e8f2fb] text-[#0755a0]">
            <Icon name="upload" className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold text-slate-800">
            {fileName ? fileName : "Bấm để chọn file CSV"}
          </span>
          <span className="text-xs text-slate-500">Chỉ nhận file .csv</span>
        </label>
      </div>

      {busy && <p className="mt-3 text-sm text-slate-500">Đang xử lý…</p>}

      {preview && (
        <div className="mt-4 text-sm">
          <div className="flex flex-wrap gap-2">
            <span className="badge badge-slate">Tổng {preview.summary.total} dòng</span>
            <span className="badge badge-green">Mới {preview.summary.new}</span>
            <span className="badge badge-amber">Trùng {preview.summary.duplicate}</span>
            <span className="badge badge-red">
              Sai định dạng {preview.summary.invalid}
            </span>
            <span className="badge badge-slate">Bị chặn {preview.summary.suppressed}</span>
          </div>
          <ul className="mt-3 max-h-56 divide-y divide-slate-100 overflow-auto rounded-lg border border-slate-100">
            {preview.preview.slice(0, 30).map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 truncate">
                  <span className="font-medium text-slate-800">
                    {r.email ?? "(không có email)"}
                  </span>
                  <span className="text-slate-500"> — {r.company}</span>
                </span>
                {verdictBadge(r)}
              </li>
            ))}
          </ul>
          {preview.summary.new > 0 && (
            <button onClick={doImport} disabled={busy} className="btn btn-primary mt-4">
              Import {preview.summary.new} liên hệ mới
            </button>
          )}
        </div>
      )}
      {msg && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${
            msg.startsWith("Đã import")
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg}
        </p>
      )}
    </div>
  );
}
