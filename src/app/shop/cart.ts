"use client";

export interface CartLine {
  productId: string;
  name: string;
  variant: string;
  price: number;
  qty: number;
}

const KEY = "mcw_cart";

export function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCart(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
    window.dispatchEvent(new Event("mcw-cart"));
  } catch {
    /* storage unavailable */
  }
}

export function addToCart(line: CartLine) {
  const lines = readCart();
  const existing = lines.find((l) => l.productId === line.productId && l.variant === line.variant);
  if (existing) existing.qty += line.qty;
  else lines.push(line);
  writeCart(lines);
}

export function clearCart() {
  writeCart([]);
}
