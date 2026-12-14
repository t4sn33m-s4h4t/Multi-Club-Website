"use client";

import { useState } from "react";

export default function PayForm({
  bidId,
  amount,
  instructions,
}: {
  bidId: string;
  amount: number;
  instructions: string;
}) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auctions/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bidId,
        transactionId: fd.get("transactionId"),
        senderNumber: fd.get("senderNumber"),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(data.message || data.error || (res.ok ? "Submitted." : "Something went wrong."));
    if (res.ok) e.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-3 p-5">
      <h2 className="font-bold">You won! Pay {amount.toLocaleString()}</h2>
      {instructions && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{instructions}</p>}
      <input name="transactionId" required placeholder="Transaction ID" className="input w-full" />
      <input name="senderNumber" placeholder="Sender number (optional)" className="input w-full" />
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "Submitting..." : "Submit payment"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </form>
  );
}
