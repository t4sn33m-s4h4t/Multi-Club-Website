"use client";
import { useState } from "react";
export default function AmbassadorForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", institution: "", message: "" });
  const [message, setMessage] = useState("");
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/apply/ambassador", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? `${data.message}${data.referralCode ? ` Your code: ${data.referralCode}` : ""}` : data.error || "Failed.");
  }
  return (
    <form onSubmit={submit} className="card mt-4 max-w-xl space-y-4 p-6">
      <div><label className="label">Name *</label><input className="input" required value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
      <div><label className="label">Email *</label><input className="input" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
      <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
      <div><label className="label">Institution</label><input className="input" value={form.institution} onChange={(e) => set("institution", e.target.value)} /></div>
      <div><label className="label">Why do you want to join?</label><textarea className="input" rows={4} value={form.message} onChange={(e) => set("message", e.target.value)} /></div>
      {message && <p className="font-medium">{message}</p>}
      <button className="btn">Apply</button>
    </form>
  );
}
