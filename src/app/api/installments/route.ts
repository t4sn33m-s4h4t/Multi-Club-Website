import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { notifyUser } from "@/lib/notify";
import { jsonError, logActivity } from "@/lib/util";

/** POST /api/installments {registrationId, parts} — admin splits feeDue into parts. */
export async function POST(req: Request) {
  const guard = await featureGuard("installments");
  if (guard) return guard;
  const session = await requireUser();
  if (!session || !(await can(session, "manage_money"))) return jsonError("Not allowed.", 403);
  const body = await req.json().catch(() => null);
  const registrationId = String(body?.registrationId ?? "");
  const parts = Math.floor(Number(body?.parts));
  if (!registrationId || !Number.isFinite(parts) || parts < 2 || parts > 12)
    return jsonError("Registration and 2-12 parts are required.");
  const reg = await db.registration.findUnique({ where: { id: registrationId } });
  if (!reg) return jsonError("Registration not found.", 404);
  if (reg.feeDue <= 0) return jsonError("This registration has no fee due.");
  const existing = await db.installmentPlan.findFirst({
    where: { registrationId, status: "active" },
  });
  if (existing) return jsonError("An active installment plan already exists for this registration.");
  const base = Math.floor(reg.feeDue / parts);
  const plan = await db.installmentPlan.create({
    data: { registrationId, userId: reg.userId, totalAmount: reg.feeDue, parts, status: "active" },
  });
  for (let i = 1; i <= parts; i++) {
    const amount = i === parts ? reg.feeDue - base * (parts - 1) : base;
    await db.installment.create({
      data: { planId: plan.id, seq: i, amount, status: "due" },
    });
  }
  await logActivity(session, "installment.create", `Registration ${registrationId}: ${parts} parts of ${reg.feeDue}`);
  await notifyUser(reg.userId, "Installment plan created", `Your fee can now be paid in ${parts} parts.`, "/installments");
  return Response.json({ ok: true, planId: plan.id });
}
