import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { verifyManualPayment } from "@/lib/payments";
import { jsonError, logActivity } from "@/lib/util";

/** POST /api/admin/payments/verify {paymentId, approve} — capability verify_payments. */
export async function POST(req: Request) {
  const session = await requireUser();
  if (!session || !(await can(session, "verify_payments"))) return jsonError("Not allowed.", 403);
  const body = await req.json().catch(() => null);
  const paymentId = String(body?.paymentId ?? "");
  const approve = Boolean(body?.approve);
  if (!paymentId) return jsonError("paymentId is required.");
  const result = await verifyManualPayment(paymentId, approve);
  if (!result.ok) return jsonError(result.error ?? "Could not decide this payment.");
  await logActivity(session, approve ? "payment.verify" : "payment.reject", paymentId);
  return Response.json({ ok: true });
}
