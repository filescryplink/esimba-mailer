"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ManualAddForm() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState("");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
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
      setOk(false);
      setMsg(data.error ?? "Thêm thất bại.");
      return;
    }
    setOk(true);
    setMsg(`Đã thêm ${data.email}.`);
    setEmail("");
    setCompany("");
    setPhone("");
    setRegion("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card p-5">
      <h2 className="section-title">Thêm liên hệ thủ công</h2>
      <p className="section-sub">Thêm từng công ty một khi không có file CSV.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email *"
          aria-label="Email"
          className="input w-full sm:w-64"
        />
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Tên công ty"
          aria-label="Tên công ty"
          className="input w-full sm:w-64"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Số điện thoại"
          aria-label="Số điện thoại"
          className="input w-full sm:w-40"
        />
        <input
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          placeholder="Khu vực (vd: Hà Nội)"
          aria-label="Khu vực"
          className="input w-full sm:w-40"
        />
        <button type="submit" className="btn btn-primary">
          Thêm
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
