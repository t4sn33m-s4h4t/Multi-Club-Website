import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment, restoreOrderStock } from "@/lib/payments";
import { jsonError, parseJson, rateLimit, clientIp } from "@/lib/util";

interface CartItem { productId: string; variant?: string; qty: number }
interface Variant { name: string; stock: number }

/** POST /api/orders — checkout with manual payment. Validates and decrements stock. */
export async function POST(req: Request) {
  const guard = await featureGuard("merch");
  if (guard) return guard;
  if (!rateLimit(`order:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts.", 429);
  const body = await req.json().catch(() => null);
  const buyerName = String(body?.buyerName ?? "").trim();
  const buyerEmail = String(body?.buyerEmail ?? "").trim();
  const buyerPhone = String(body?.buyerPhone ?? "").trim();
  const transactionId = String(body?.transactionId ?? "").trim();
  const senderNumber = String(body?.senderNumber ?? "").trim();
  const items: CartItem[] = Array.isArray(body?.items) ? body.items : [];
  if (!buyerName || !transactionId) return jsonError("Name and transaction ID are required.");
  if (!items.length) return jsonError("Your cart is empty.");

  // Validate everything before touching stock.
  const lines: { productId: string; name: string; variant: string; price: number; qty: number }[] = [];
  for (const item of items) {
    const qty = Math.floor(Number(item.qty));
    if (!item.productId || !Number.isFinite(qty) || qty <= 0) return jsonError("Invalid cart item.");
    const product = await db.product.findUnique({ where: { id: String(item.productId) } });
    if (!product || !product.published) return jsonError("A product in your cart is unavailable.", 404);
    const variants = parseJson<Variant[]>(product.variants, []);
    const variantName = String(item.variant ?? "");
    if (variants.length) {
      const v = variants.find((x) => x.name === variantName);
      if (!v) return jsonError(`Please choose a variant for ${product.nameEn}.`);
      if (v.stock < qty) return jsonError(`Only ${v.stock} left of ${product.nameEn} (${v.name}).`);
    } else if (product.stock < qty) {
      return jsonError(`Only ${product.stock} left of ${product.nameEn}.`);
    }
    lines.push({ productId: product.id, name: product.nameEn, variant: variantName, price: product.price, qty });
  }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  // Decrement stock (re-read each product to reduce race window).
  for (const line of lines) {
    const product = await db.product.findUnique({ where: { id: line.productId } });
    if (!product) continue;
    const variants = parseJson<Variant[]>(product.variants, []);
    if (line.variant && variants.length) {
      const v = variants.find((x) => x.name === line.variant);
      if (v) v.stock = Math.max(0, v.stock - line.qty);
      await db.product.update({
        where: { id: product.id },
        data: { variants: JSON.stringify(variants), stock: Math.max(0, product.stock - line.qty) },
      });
    } else {
      await db.product.update({
        where: { id: product.id },
        data: { stock: Math.max(0, product.stock - line.qty) },
      });
    }
  }

  const session = await getSession();
  const order = await db.order.create({
    data: {
      userId: session?.id ?? "", buyerName, buyerEmail, buyerPhone,
      items: JSON.stringify(lines), total, transactionId, senderNumber, status: "pending",
    },
  });
  const pay = await submitManualPayment({
    kind: "order", refId: order.id, userId: session?.id ?? "",
    payerName: buyerName, payerEmail: buyerEmail, transactionId, senderNumber, amount: total,
  });
  if (!pay.ok) {
    await restoreOrderStock(order.items);
    await db.order.delete({ where: { id: order.id } }).catch(() => null);
    return jsonError(pay.error ?? "Payment could not be recorded.");
  }
  return Response.json({ ok: true, orderId: order.id, total, message: "Order placed. It will be confirmed after payment verification." });
}
