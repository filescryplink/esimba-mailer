"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PauseToggle({
  paused,
  dailyLimit,
}: {
  paused: boolean;
  dailyLimit: number;
}) {
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(dailyLimit);
  const router = useRouter();

  async function save(patch: { paused?: boolean; daily_limit?: number }) {
    setBusy(true);
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={() => save({ paused: !paused })}
        disabled={busy}
        className={`rounded px-4 py-2 font-semibold text-white disabled:opacity-50 ${
          paused ? "bg-green-600" : "bg-amber-600"
        }`}
      >
        {paused ? "▶️ Tiếp tục gửi" : "⏸️ Tạm dừng gửi"}
      </button>
      <label className="flex items-center gap-2 text-sm">
        Giới hạn/ngày:
        <input
          type="number"
          min={10}
          max={100}
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="w-20 rounded border border-slate-300 px-2 py-1"
        />
        <button
          onClick={() => save({ daily_limit: limit })}
          disabled={busy}
          className="rounded bg-slate-700 px-3 py-1.5 text-white disabled:opacity-50"
        >
          Lưu
        </button>
      </label>
      <span className="text-xs text-slate-500">
        Resend Free tối đa 100/ngày — mặc định 90 để còn dư.
      </span>
    </div>
  );
}
