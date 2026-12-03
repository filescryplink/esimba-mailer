"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CampaignForm() {
  const [name, setName] = useState("");
  const [dailyLimit, setDailyLimit] = useState(90);
  const [rotation, setRotation] = useState(true);
  const [msg, setMsg] = useState("");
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
      setMsg(`❌ ${data.error ?? "Tạo thất bại."}`);
      return;
    }
    setMsg("✅ Đã tạo chiến dịch. Bấm “Kích hoạt” để cron bắt đầu gửi.");
    setName("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="rounded-lg bg-white p-4 shadow">
      <h2 className="mb-3 font-semibold">Tạo chiến dịch mới</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-sm">Tên chiến dịch *</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="vd: Mời đối tác đợt 1 — Hà Nội"
            className="w-80 rounded border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">Giới hạn/ngày (10–100)</span>
          <input
            type="number"
            min={10}
            max={100}
            value={dailyLimit}
            onChange={(e) => setDailyLimit(Number(e.target.value))}
            className="w-24 rounded border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={rotation}
            onChange={(e) => setRotation(e.target.checked)}
          />
          Xoay mẫu 1→2→4→5→6
        </label>
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="rounded bg-[#0876ce] px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          Tạo chiến dịch
        </button>
      </div>
      {msg && <p className="mt-2 text-sm text-slate-600">{msg}</p>}
    </form>
  );
}
