"use client";
import { useState } from "react";
export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", body: "", website: "" });
  const [message, setMessage] = useState("");
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Message sent. Thank you." : data.error || "Failed to send.");
    if (res.ok) setForm({ name: "", email: "", subject: "", body: "", website: "" });
  }
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="text-3xl font-bold">Contact</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <div><label className="label">Name *</label>
          <input className="input" required value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="label">Email</label>
          <input className="input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
        <div><label className="label">Subject</label>
          <input className="input" value={form.subject} onChange={(e) => set("subject", e.target.value)} /></div>
        <div><label className="label">Message *</label>
          <textarea className="input" rows={5} required value={form.body} onChange={(e) => set("body", e.target.value)} /></div>
        <input className="hidden" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
        {message && <p className="font-medium">{message}</p>}
        <button className="btn w-full">Send message</button>
      </form>
    </div>
  );
}
