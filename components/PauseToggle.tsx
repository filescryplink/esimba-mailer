"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";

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
        className={`btn ${paused ? "btn-success" : "btn-warn"}`}
      >
        <Icon name={paused ? "play" : "pause"} className="h-4 w-4" />
        {paused ? "Tiếp tục gửi" : "Tạm dừng gửi"}
      </button>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        Giới hạn/ngày:
        <input
          type="number"
          min={10}
          max={100}
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          aria-label="Giới hạn gửi mỗi ngày"
          className="input w-20 px-2 py-1.5 text-center tabular-nums"
        />
        <button
          onClick={() => save({ daily_limit: limit })}
          disabled={busy}
          className="btn btn-dark btn-sm"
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
