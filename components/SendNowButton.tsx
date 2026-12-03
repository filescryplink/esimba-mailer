"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";

export default function SendNowButton({ disabled }: { disabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string>("");
  const router = useRouter();

  async function run() {
    if (!confirm("Gửi ngay 1 đợt (tối đa tới hết giới hạn hôm nay)?")) return;
    setBusy(true);
    setResult("");
    const res = await fetch("/api/send-now", { method: "POST" });
    const data = await res.json();
    if (data.stoppedReason) {
      setResult(`Dừng: ${data.stoppedReason} (đã gửi ${data.succeeded ?? 0}/${data.attempted ?? 0})`);
    } else {
      setResult(`Đã gửi ${data.succeeded}/${data.attempted} mail.${data.rateLimited ? " Dừng do rate limit." : ""}`);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div>
      <button onClick={run} disabled={busy || disabled} className="btn btn-primary">
        <Icon name="plane" className="h-4 w-4" />
        {busy ? "Đang gửi… (đừng đóng trang)" : "Gửi ngay 1 đợt"}
      </button>
      {result && (
        <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          {result}
        </p>
      )}
    </div>
  );
}
