"use client";

import { useEffect, useState } from "react";
import { readCart, writeCart, clearCart, type CartLine } from "./cart";

export default function CartPanel({ instructions }: { instructions: string }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => setLines(readCart());
    sync();
    window.addEventListener("mcw-cart", sync);
    return () => window.removeEventListener("mcw-cart", sync);
  }, []);

  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  function setQty(index: number, qty: number) {
    const next = lines
      .map((l, i) => (i === index ? { ...l, qty } : l))
      .filter((l) => l.qty > 0);
    writeCart(next);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buyerName: fd.get("buyerName"),
        buyerEmail: fd.get("buyerEmail"),
        buyerPhone: fd.get("buyerPhone"),
        transactionId: fd.get("transactionId"),
        senderNumber: fd.get("senderNumber"),
        items: lines.map((l) => ({ productId: l.productId, variant: l.variant, qty: l.qty })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      clearCart();
      e.currentTarget.reset();
    }
    setMsg(data.message || data.error || (res.ok ? "Order placed." : "Something went wrong."));
  }

  return (
    <div className="card h-fit p-5">
      <h2 className="font-bold">Your cart</h2>
      {lines.length === 0 ? (
        <p className="mt-2 text-sm">Your cart is empty.</p>
      ) : (
        <>
          <ul className="mt-3 space-y-2">
            {lines.map((l, i) => (
              <li key={`${l.productId}-${l.variant}`} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  {l.name}
                  {l.variant ? ` (${l.variant})` : ""} - {l.price.toLocaleString()}
                </span>
                <span className="flex items-center gap-1">
                  <button type="button" className="btn-outline px-2 py-0.5" onClick={() => setQty(i, l.qty - 1)}>-</button>
                  <span className="w-6 text-center">{l.qty}</span>
                  <button type="button" className="btn-outline px-2 py-0.5" onClick={() => setQty(i, l.qty + 1)}>+</button>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 font-bold">Total: {total.toLocaleString()}</p>
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <h3 className="font-bold">Checkout</h3>
            {instructions && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{instructions}</p>}
            <input name="buyerName" required placeholder="Your name" className="input w-full" />
            <input name="buyerEmail" type="email" placeholder="Email (optional)" className="input w-full" />
            <input name="buyerPhone" placeholder="Phone" className="input w-full" />
            <input name="transactionId" required placeholder="Transaction ID" className="input w-full" />
            <input name="senderNumber" placeholder="Sender number (optional)" className="input w-full" />
            <button type="submit" disabled={busy} className="btn w-full">
              {busy ? "Placing order..." : "Place order"}
            </button>
          </form>
        </>
      )}
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </div>
  );
}
