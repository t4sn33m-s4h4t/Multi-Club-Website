"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

async function post(url: string, body: unknown, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export function PaymentDecision({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function decide(approve: boolean) {
    setBusy(true);
    const { ok, data } = await post("/api/admin/payments/verify", { paymentId, approve });
    setBusy(false);
    if (ok) router.refresh();
    else setMsg(data.error || "Failed.");
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={busy} className="btn px-3 py-1 text-sm" onClick={() => decide(true)}>
        Verify
      </button>
      <button type="button" disabled={busy} className="btn-outline px-3 py-1 text-sm" onClick={() => decide(false)}>
        Reject
      </button>
      {msg && <span className="text-sm">{msg}</span>}
    </span>
  );
}

export function BudgetDecision({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function decide(approve: boolean) {
    setBusy(true);
    const { ok, data } = await post("/api/admin/finance/budget-request", { id: requestId, approve }, "PATCH");
    setBusy(false);
    if (ok) router.refresh();
    else setMsg(data.error || "Failed.");
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={busy} className="btn px-3 py-1 text-sm" onClick={() => decide(true)}>
        Approve
      </button>
      <button type="button" disabled={busy} className="btn-outline px-3 py-1 text-sm" onClick={() => decide(false)}>
        Reject
      </button>
      {msg && <span className="text-sm">{msg}</span>}
    </span>
  );
}

export function RaffleDrawButton({ raffleId }: { raffleId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function draw() {
    if (!window.confirm("Draw the winner now? This cannot be undone.")) return;
    setBusy(true);
    const { ok, data } = await post("/api/raffles/draw", { raffleId });
    setBusy(false);
    if (ok) {
      setMsg(`Winner: ${data.winnerName} (${data.winnerCode})`);
      router.refresh();
    } else setMsg(data.error || "Failed.");
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={busy} className="btn px-3 py-1 text-sm" onClick={draw}>
        {busy ? "Drawing..." : "Draw winner"}
      </button>
      {msg && <span className="text-sm font-medium">{msg}</span>}
    </span>
  );
}

export function AuctionCloseButton({ auctionId }: { auctionId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function close() {
    if (!window.confirm("Close this auction now? The highest bid wins.")) return;
    setBusy(true);
    const { ok, data } = await post("/api/auctions/close", { auctionId });
    setBusy(false);
    if (ok) {
      setMsg(data.winnerName ? `Winner: ${data.winnerName}` : "Closed, no bids.");
      router.refresh();
    } else setMsg(data.error || "Failed.");
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={busy} className="btn px-3 py-1 text-sm" onClick={close}>
        {busy ? "Closing..." : "Close auction"}
      </button>
      {msg && <span className="text-sm font-medium">{msg}</span>}
    </span>
  );
}
