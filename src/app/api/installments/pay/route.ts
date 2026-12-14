import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment } from "@/lib/payments";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

/** POST /api/installments/pay {installmentId, transactionId, senderNumber} */
export async function POST(req: Request) {
  const guard = await featureGuard("installments");
  if (guard) return guard;
  if (!rateLimit(`installment:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts.", 429);
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  const installmentId = String(body?.installmentId ?? "");
  const transactionId = String(body?.transactionId ?? "").trim();
  const senderNumber = String(body?.senderNumber ?? "").trim();
  if (!installmentId || !transactionId) return jsonError("Installment and transaction ID are required.");
  const inst = await db.installment.findUnique({
    where: { id: installmentId },
    include: { plan: true },
  });
  if (!inst || inst.plan.userId !== session.id) return jsonError("Installment not found.", 404);
  if (inst.status === "verified") return jsonError("This part is already paid.");
  if (inst.status === "pending") return jsonError("This part is already awaiting verification.");
  const pay = await submitManualPayment({
    kind: "installment", refId: inst.id,
    registrationId: inst.plan.registrationId || null,
    userId: session.id, payerName: session.name, payerEmail: session.email,
    transactionId, senderNumber, amount: inst.amount,
  });
  if (!pay.ok) return jsonError(pay.error ?? "Payment could not be recorded.");
  await db.installment.update({
    where: { id: inst.id },
    data: { status: "pending", transactionId, senderNumber },
  });
  return Response.json({ ok: true, message: "Transaction ID submitted. The club will verify it." });
}
