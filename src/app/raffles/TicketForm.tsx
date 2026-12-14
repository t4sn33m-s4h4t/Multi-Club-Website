"use client";

import { useState } from "react";

export default function TicketForm({ raffleId, instructions }: { raffleId: string; instructions: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/raffles/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        raffleId,
        name: fd.get("name"),
        email: fd.get("email"),
        transactionId: fd.get("transactionId"),
        senderNumber: fd.get("senderNumber"),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(data.message || data.error || (res.ok ? "Ticket reserved." : "Something went wrong."));
    if (res.ok) e.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      {instructions && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{instructions}</p>}
      <input name="name" required placeholder="Your name" className="input w-full" />
      <input name="email" type="email" placeholder="Email (optional)" className="input w-full" />
      <input name="transactionId" required placeholder="Transaction ID" className="input w-full" />
      <input name="senderNumber" placeholder="Sender number (optional)" className="input w-full" />
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "Submitting..." : "Buy ticket"}
      </button>
      {msg && <p className="text-sm font-medium">{msg}</p>}
    </form>
  );
}
