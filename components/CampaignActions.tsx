"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";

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
          className="btn btn-success btn-sm"
        >
          <Icon name="play" className="h-4 w-4" />
          Kích hoạt
        </button>
      )}
      {isActive && (
        <button
          onClick={() => act("pause")}
          disabled={busy}
          className="btn btn-warn btn-sm"
        >
          <Icon name="pause" className="h-4 w-4" />
          Tạm dừng
        </button>
      )}
    </div>
  );
}
