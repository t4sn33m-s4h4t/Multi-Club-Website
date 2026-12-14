"use client";

import { useState } from "react";

/**
 * Shared manual-payment donation form. Posts to the given endpoint
 * with the given fixed fields (campaignId or slug) merged in.
 */
export default function DonateForm({
  endpoint,
  fixed,
  instructions,
}: {
  endpoint: string;
  fixed: Record<string, string>;
  instructions: string;
}) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...fixed,
        name: fd.get("name"),
        email: fd.get("email"),
        amount: Number(fd.get("amount")),
        transactionId: fd.get("transactionId"),
        senderNumber: fd.get("senderNumber"),
        anonymous: fd.get("anonymous") === "on",
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(data.message || data.error || (res.ok ? "Submitted." : "Something went wrong."));
    if (res.ok) e.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-3 p-5">
      <h2 className="font-bold">Donate</h2>
      {instructions && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{instructions}</p>}
      <input name="name" required placeholder="Your name" className="input w-full" />
      <input name="email" type="email" placeholder="Email (optional)" className="input w-full" />
      <input name="amount" type="number" min={1} required placeholder="Amount" className="input w-full" />
      <input name="transactionId" required placeholder="Transaction ID" className="input w-full" />
      <input name="senderNumber" placeholder="Sender number (optional)" className="input w-full" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="anonymous" /> Show as anonymous on the donor wall
      </label>
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "Submitting..." : "Submit donation"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </form>
  );
}
