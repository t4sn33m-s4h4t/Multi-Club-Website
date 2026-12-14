"use client";

import { useState } from "react";
import { addToCart } from "./cart";

export interface VariantOption {
  name: string;
  stock: number;
}

export default function AddToCart({
  productId,
  name,
  price,
  stock,
  variants,
}: {
  productId: string;
  name: string;
  price: number;
  stock: number;
  variants: VariantOption[];
}) {
  const [variant, setVariant] = useState(variants.find((v) => v.stock > 0)?.name ?? "");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const available = variants.length
    ? (variants.find((v) => v.name === variant)?.stock ?? 0)
    : stock;

  return (
    <div className="space-y-3">
      {variants.length > 0 && (
        <label className="block text-sm">
          Variant
          <select
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            className="input mt-1 w-full"
          >
            {variants.map((v) => (
              <option key={v.name} value={v.name} disabled={v.stock <= 0}>
                {v.name} {v.stock <= 0 ? "(sold out)" : `(${v.stock} left)`}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-sm">
        Quantity
        <input
          type="number"
          min={1}
          max={Math.max(1, available)}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
          className="input mt-1 w-24"
        />
      </label>
      <button
        type="button"
        disabled={available <= 0}
        className="btn"
        onClick={() => {
          addToCart({ productId, name, variant, price, qty: Math.min(qty, available) });
          setMsg("Added to cart.");
        }}
      >
        {available <= 0 ? "Sold out" : "Add to cart"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  );
}
