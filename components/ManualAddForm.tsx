"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ManualAddForm() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState("");
  const [msg, setMsg] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, company, phone, region }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(`❌ ${data.error ?? "Thêm thất bại."}`);
      return;
    }
    setMsg(`✅ Đã thêm ${data.email}.`);
    setEmail("");
    setCompany("");
    setPhone("");
    setRegion("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="rounded-lg bg-white p-4 shadow">
      <h2 className="mb-3 font-semibold">Thêm liên hệ thủ công</h2>
      <div className="flex flex-wrap gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email *"
          className="w-64 rounded border border-slate-300 px-3 py-2"
        />
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Tên công ty"
          className="w-64 rounded border border-slate-300 px-3 py-2"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Số điện thoại"
          className="w-40 rounded border border-slate-300 px-3 py-2"
        />
        <input
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          placeholder="Khu vực (vd: Hà Nội)"
          className="w-40 rounded border border-slate-300 px-3 py-2"
        />
        <button type="submit" className="rounded bg-[#0876ce] px-4 py-2 font-semibold text-white">
          Thêm
        </button>
      </div>
      {msg && <p className="mt-2 text-sm text-slate-600">{msg}</p>}
    </form>
  );
}
