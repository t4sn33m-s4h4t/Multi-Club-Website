"use client";
import { useState } from "react";
import Link from "next/link";
export default function RegisterForm({ googleEnabled, inviteCode = "" }: { googleEnabled: boolean; inviteCode?: string }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", institution: "", inviteCode });
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || "Registration failed."); return; }
    setDone(data.message || "Account created. Verify your email.");
  }
  if (done) return (
    <div className="mx-auto max-w-md py-12"><h1 className="text-3xl font-bold">Almost done</h1>
      <div className="card mt-6 p-6"><p>{done}</p>
      <p className="mt-3 text-sm">After verifying, <Link href="/login" className="underline">login</Link> and register for events.</p></div></div>
  );
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl font-bold">Create account</h1>
      {inviteCode && <p className="mt-2 text-sm">You are joining with an invite code.</p>}
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <div><label className="label">Full name *</label><input className="input" required value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="label">Email *</label><input className="input" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
        <div><label className="label">Password * (at least 8 characters)</label><input className="input" type="password" required value={form.password} onChange={(e) => set("password", e.target.value)} /></div>
        <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        <div><label className="label">Institution</label><input className="input" value={form.institution} onChange={(e) => set("institution", e.target.value)} /></div>
        <div><label className="label">Invite code (optional)</label><input className="input" value={form.inviteCode} onChange={(e) => set("inviteCode", e.target.value)} /></div>
        {error && <p className="font-medium text-red-600">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
        {googleEnabled && <a href="/api/auth/google" className="btn-outline block w-full text-center">Continue with Google</a>}
        <p className="text-sm">Already have an account? <Link href="/login" className="underline">Login</Link></p>
      </form>
    </div>
  );
}
