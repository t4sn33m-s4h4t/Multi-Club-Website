import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

export async function POST(req: Request) {
  const guard = (await featureGuard("statusLookup")) ?? (await featureGuard("events"));
  if (guard) return guard;
  if (!rateLimit(`status:${clientIp(req)}`, 10, 60_000))
    return jsonError("Too many attempts. Please wait a minute.", 429);
  const body = await req.json().catch(() => null);
  const code = String(body?.code ?? "").trim().toUpperCase();
  const phone = String(body?.phone ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  let where;
  if (code) {
    where = { entryCode: code };
  } else if (phone && email) {
    where = { user: { phone, email } };
  } else {
    return jsonError("Enter your entry code, or your phone and email together.");
  }
  const registrations = await db.registration.findMany({
    where,
    include: { segment: { include: { event: true } }, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  if (registrations.length === 0)
    return jsonError("No registration found with those details.", 404);
  return Response.json({
    ok: true,
    registrations: registrations.map((r) => ({
      name: r.user.name,
      teamName: r.teamName,
      event: r.segment.event.titleEn,
      segment: r.segment.titleEn,
      feeDue: r.feeDue,
      paymentStatus: r.paymentStatus,
      receiptNo: r.receiptNo,
      entered: Boolean(r.enteredAt),
      enteredAt: r.enteredAt,
      round: r.round,
      roundStatus: r.roundStatus,
      eventDate: r.segment.event.startDate,
    })),
  });
}
