"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PayInstallmentForm({ installmentId }: { installmentId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/installments/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        installmentId,
        transactionId: fd.get("transactionId"),
        senderNumber: fd.get("senderNumber"),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(data.message || data.error || (res.ok ? "Submitted." : "Something went wrong."));
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <input name="transactionId" required placeholder="Transaction ID" className="input w-44" />
      <input name="senderNumber" placeholder="Sender number" className="input w-36" />
      <button type="submit" disabled={busy} className="btn">
        {busy ? "..." : "Pay"}
      </button>
      {msg && <span className="text-sm">{msg}</span>}
    </form>
  );
}
