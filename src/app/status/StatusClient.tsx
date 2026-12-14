"use client";
import { useState } from "react";

interface Row {
  name: string; teamName: string; event: string; segment: string;
  feeDue: number; paymentStatus: string; receiptNo: string;
  entered: boolean; round: number; roundStatus: string; eventDate: string | null;
}

export default function StatusClient() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setRows([]);
    const res = await fetch("/api/status", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(code.trim() ? { code } : { phone, email }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || "Lookup failed."); return; }
    setRows(data.registrations ?? []);
  }
  return (
    <div className="mx-auto max-w-2xl py-10">
      <h1 className="text-3xl font-bold">Registration Status</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        No login needed. Enter your entry code, or the phone and email you registered with.
      </p>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-5">
        <div><label className="label">Entry code</label>
          <input className="input" placeholder="ENTRY-XXXX-XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <p className="text-center text-sm font-semibold" style={{ color: "var(--color-muted)" }}>or</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Phone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div><label className="label">Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        </div>
        {error && <p className="font-medium text-red-600">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Checking..." : "Check status"}</button>
      </form>
      <div className="mt-6 space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="card p-5">
            <p className="font-bold">{r.teamName || r.name}</p>
            <p>{r.event} · {r.segment}{r.eventDate ? ` · ${new Date(r.eventDate).toLocaleDateString()}` : ""}</p>
            <ul className="mt-2 space-y-1 text-sm font-medium">
              <li>Fee due: {r.feeDue} · Payment: {r.paymentStatus}{r.receiptNo ? ` · Receipt ${r.receiptNo}` : ""}</li>
              <li>Entry: {r.entered ? "Already entered" : "Not entered yet"}</li>
              <li>Round: {r.round} ({r.roundStatus})</li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
