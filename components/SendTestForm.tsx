"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SendTestForm() {
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/send-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to }),
    });
    const data = await res.json();
    setOk(res.ok);
    setMsg(
      res.ok
        ? `Đã gửi thử tới ${to} (Resend id: ${data.resendId ?? "?"}). Kiểm tra hộp thư (cả Spam).`
        : `${data.error ?? "Gửi thử thất bại."}`
    );
    setBusy(false);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        type="email"
        required
        value={to}
        onChange={(e) => setTo(e.target.value)}
        placeholder="email-cua-ban@example.com"
        aria-label="Email nhận thư thử"
        className="input w-full sm:w-72"
      />
      <button type="submit" disabled={busy || !to} className="btn btn-dark">
        {busy ? "Đang gửi…" : "Gửi thử mẫu 1"}
      </button>
      {msg && (
        <p
          className={`w-full rounded-lg px-3 py-2 text-sm ${
            ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg}
        </p>
      )}
      <p className="w-full text-xs text-slate-500">
        Gửi thử vẫn tính vào giới hạn ngày hôm nay và được ghi log.
      </p>
    </form>
  );
}
