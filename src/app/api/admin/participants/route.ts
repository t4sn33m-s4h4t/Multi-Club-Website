import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { verifyManualPayment } from "@/lib/payments";
import { notifyUser } from "@/lib/notify";
import { jsonError, logActivity, randomCode } from "@/lib/util";

/** After a payment decision, settle registration status from verified total. */
async function settleRegistration(registrationId: string) {
  const reg = await db.registration.findUnique({ where: { id: registrationId } });
  if (!reg) return null;
  const verified = await db.payment.aggregate({
    where: { registrationId, status: "verified" },
    _sum: { amount: true },
  });
  const verifiedTotal = verified._sum.amount ?? 0;
  const pending = await db.payment.count({ where: { registrationId, status: "pending" } });
  const paid = reg.feeDue === 0 || verifiedTotal >= reg.feeDue;
  const updated = await db.registration.update({
    where: { id: reg.id },
    data: {
      paymentStatus: paid ? "paid" : pending > 0 ? "pending" : "unpaid",
      // Receipt is issued even for a verified partial payment.
      receiptNo: reg.receiptNo || (verifiedTotal > 0 ? randomCode("RCPT") : ""),
    },
  });
  return { registration: updated, verifiedTotal, remaining: Math.max(0, reg.feeDue - verifiedTotal) };
}

export async function GET(req: Request) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const status = url.searchParams.get("status") ?? "";
  const registrations = await db.registration.findMany({
    where: {
      ...(status ? { paymentStatus: status } : {}),
      ...(q
        ? {
            OR: [
              { user: { name: { contains: q } } },
              { user: { email: { contains: q } } },
              { teamName: { contains: q } },
              { entryCode: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, institution: true } },
      segment: { include: { event: true } },
      payments: { orderBy: { createdAt: "desc" } },
      certificates: true,
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return Response.json({ registrations });
}

export async function POST(req: Request) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.registrationId || !body?.action) return jsonError("Registration and action required.");
  const registration = await db.registration.findUnique({
    where: { id: String(body.registrationId) },
    include: { user: true, segment: true },
  });
  if (!registration) return jsonError("Registration not found.", 404);

  // Verify / reject one specific payment (supports partial payments).
  if (body.action === "verifyPayment" || body.action === "rejectSinglePayment" ||
      (body.action === "rejectPayment" && body.paymentId)) {
    if (!body.paymentId) return jsonError("Payment ID required.");
    const payment = await db.payment.findUnique({ where: { id: String(body.paymentId) } });
    if (!payment || payment.registrationId !== registration.id)
      return jsonError("Payment not found for this registration.", 404);
    const approve = body.action === "verifyPayment";
    const result = await verifyManualPayment(payment.id, approve);
    if (!result.ok) return jsonError(result.error || "Could not decide payment.");
    const settled = await settleRegistration(registration.id);
    if (approve && settled && settled.remaining > 0) {
      await notifyUser(
        registration.userId,
        "Partial payment verified",
        `Verified so far: ${settled.verifiedTotal} of ${registration.feeDue}. Remaining: ${settled.remaining}. Receipt: ${settled.registration.receiptNo}`,
        "/profile"
      );
    }
    await logActivity(session, approve ? "participant.verifyPayment" : "participant.rejectPayment", registration.user.name);
    return Response.json({
      ok: true,
      paymentStatus: settled?.registration.paymentStatus,
      receiptNo: settled?.registration.receiptNo,
      verifiedTotal: settled?.verifiedTotal,
      remaining: settled?.remaining,
    });
  }

  if (body.action === "markPaid") {
    const pending = await db.payment.findMany({
      where: { registrationId: registration.id, status: "pending" },
    });
    for (const payment of pending) await verifyManualPayment(payment.id, true);
    // Admin override: mark fully paid even if verified total is short.
    const updated = await db.registration.update({
      where: { id: registration.id },
      data: {
        paymentStatus: "paid",
        receiptNo: registration.receiptNo || randomCode("RCPT"),
      },
    });
    await sendMail({
      to: registration.user.email,
      subject: `Payment confirmed: ${registration.segment.titleEn}`,
      text: `Hello ${registration.user.name}, your payment for ${registration.segment.titleEn} is confirmed. Entry code: ${registration.entryCode}`,
    }).catch(() => null);
    await logActivity(session, "participant.markPaid", registration.user.name);
    return Response.json({ ok: true, paymentStatus: updated.paymentStatus, receiptNo: updated.receiptNo });
  }
  if (body.action === "rejectPayment") {
    const pending = await db.payment.findMany({
      where: { registrationId: registration.id, status: "pending" },
    });
    for (const payment of pending) await verifyManualPayment(payment.id, false);
    const settled = await settleRegistration(registration.id);
    await logActivity(session, "participant.rejectPayment", registration.user.name);
    return Response.json({ ok: true, paymentStatus: settled?.registration.paymentStatus });
  }
  if (body.action === "resetEntry") {
    await db.registration.update({
      where: { id: registration.id },
      data: { enteredAt: null },
    });
    await logActivity(session, "participant.resetEntry", registration.user.name);
    return Response.json({ ok: true });
  }
  return jsonError("Unknown action.");
}
