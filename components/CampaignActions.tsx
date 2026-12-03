"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CampaignActions({
  id,
  status,
  isActive,
}: {
  id: number;
  status: string;
  isActive: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function act(action: "activate" | "pause") {
    setBusy(true);
    await fetch(`/api/campaigns/${id}/${action}`, { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      {status !== "active" && (
        <button
          onClick={() => act("activate")}
          disabled={busy}
          className="rounded bg-green-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          ▶️ Kích hoạt
        </button>
      )}
      {isActive && (
        <button
          onClick={() => act("pause")}
          disabled={busy}
          className="rounded bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          ⏸️ Tạm dừng
        </button>
      )}
    </div>
  );
}
