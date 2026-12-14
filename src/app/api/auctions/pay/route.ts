import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment } from "@/lib/payments";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

/** POST /api/auctions/pay {bidId, transactionId, senderNumber} — winner pays. */
export async function POST(req: Request) {
  const guard = await featureGuard("auctions");
  if (guard) return guard;
  if (!rateLimit(`auction-pay:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts.", 429);
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  const bidId = String(body?.bidId ?? "");
  const transactionId = String(body?.transactionId ?? "").trim();
  const senderNumber = String(body?.senderNumber ?? "").trim();
  if (!bidId || !transactionId) return jsonError("Bid and transaction ID are required.");
  const bid = await db.auctionBid.findUnique({ where: { id: bidId } });
  if (!bid || bid.userId !== session.id) return jsonError("Bid not found.", 404);
  if (bid.status !== "winner") return jsonError("Only the winning bid can be paid.");
  const pay = await submitManualPayment({
    kind: "auction", refId: bid.id, userId: session.id,
    payerName: session.name, payerEmail: session.email,
    transactionId, senderNumber, amount: bid.amount,
  });
  if (!pay.ok) return jsonError(pay.error ?? "Payment could not be recorded.");
  await db.auctionBid.update({ where: { id: bid.id }, data: { transactionId } });
  return Response.json({ ok: true, message: "Transaction ID submitted. The club will verify it." });
}
