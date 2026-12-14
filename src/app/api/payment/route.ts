import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment } from "@/lib/payments";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

export async function POST(req: Request) {
  const guard = (await featureGuard("payments")) ?? (await featureGuard("events"));
  if (guard) return guard;
  if (!rateLimit(`payment:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts", 429);
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  if (!body?.registrationId || !body?.transactionId)
    return jsonError("Registration and transaction ID are required.");
  const registration = await db.registration.findUnique({
    where: { id: String(body.registrationId) },
    include: { user: true },
  });
  if (!registration || registration.userId !== session.id)
    return jsonError("Registration not found.", 404);
  if (registration.paymentStatus === "paid") return jsonError("Already marked as paid.");

  const verified = await db.payment.aggregate({
    where: { registrationId: registration.id, status: "verified" },
    _sum: { amount: true },
  });
  const verifiedTotal = verified._sum.amount ?? 0;
  const remaining = Math.max(0, registration.feeDue - verifiedTotal);
  let amount = remaining;
  if (body.amount !== undefined && body.amount !== null && body.amount !== "") {
    amount = Math.round(Number(body.amount));
    if (!Number.isFinite(amount) || amount <= 0)
      return jsonError("Amount must be a positive number.");
  }
  if (amount <= 0) return jsonError("Nothing left to pay for this registration.");

  const result = await submitManualPayment({
    kind: "registration",
    refId: registration.id,
    registrationId: registration.id,
    userId: session.id,
    payerName: registration.user.name,
    payerEmail: registration.user.email,
    transactionId: String(body.transactionId),
    senderNumber: String(body.senderNumber ?? ""),
    amount,
  });
  if (!result.ok) return jsonError(result.error || "Could not submit payment.");

  await db.registration.update({
    where: { id: registration.id },
    data: { paymentStatus: "pending" },
  });
  return Response.json({
    ok: true,
    paymentId: result.paymentId,
    amount,
    feeDue: registration.feeDue,
    verifiedTotal,
    remainingAfterVerification: Math.max(0, remaining - amount),
    partial: amount < remaining,
    message: "Transaction ID submitted. The club will verify it.",
  });
}
