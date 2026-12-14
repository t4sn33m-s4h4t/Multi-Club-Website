"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BidForm({ auctionId, floor }: { auctionId: string; floor: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auctions/bid", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auctionId, amount: Number(fd.get("amount")) }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setMsg(`You are the highest bidder at ${Number(data.currentBid).toLocaleString()}.`);
      router.refresh();
    } else {
      setMsg(data.error || "Something went wrong.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-3 p-5">
      <h2 className="font-bold">Place a bid</h2>
      <p className="text-sm" style={{ color: "var(--color-muted)" }}>
        Must be more than {floor.toLocaleString()}.
      </p>
      <input name="amount" type="number" min={floor + 1} required placeholder="Your bid" className="input w-full" />
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "Bidding..." : "Bid"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </form>
  );
}
