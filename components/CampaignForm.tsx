"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CampaignForm() {
  const [name, setName] = useState("");
  const [dailyLimit, setDailyLimit] = useState(90);
  const [rotation, setRotation] = useState(true);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        daily_limit: dailyLimit,
        rotation_enabled: rotation,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setOk(false);
      setMsg(data.error ?? "Tạo thất bại.");
      return;
    }
    setOk(true);
    setMsg("Đã tạo chiến dịch. Bấm “Kích hoạt” để cron bắt đầu gửi.");
    setName("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card p-5">
      <h2 className="section-title">Tạo chiến dịch mới</h2>
      <p className="section-sub">
        Chiến dịch mới bắt đầu ở trạng thái nháp — kích hoạt để cron bắt đầu gửi.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-64 flex-1">
          <span className="label">Tên chiến dịch *</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="vd: Mời đối tác đợt 1 — Hà Nội"
            className="input w-full"
          />
        </label>
        <label className="block">
          <span className="label">Giới hạn/ngày (10–100)</span>
          <input
            type="number"
            min={10}
            max={100}
            value={dailyLimit}
            onChange={(e) => setDailyLimit(Number(e.target.value))}
            className="input w-28 text-center tabular-nums"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={rotation}
            onChange={(e) => setRotation(e.target.checked)}
            className="h-4 w-4 accent-[#0876ce]"
          />
          Xoay mẫu 1→2→4→5→6
        </label>
        <button type="submit" disabled={busy || !name.trim()} className="btn btn-primary">
          Tạo chiến dịch
        </button>
      </div>
      {msg && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${
            ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg}
        </p>
      )}
    </form>
  );
}
