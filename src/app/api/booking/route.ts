import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, logActivity } from "@/lib/util";
import { notifyUser } from "@/lib/notify";

export async function POST(req: Request) {
  const guard = await featureGuard("booking");
  if (guard) return guard;
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  if (!body?.facilityId || !body?.startsAt || !body?.endsAt)
    return jsonError("Facility, start and end time are required.");
  const startsAt = new Date(String(body.startsAt));
  const endsAt = new Date(String(body.endsAt));
  if (isNaN(startsAt.getTime()) || isNaN(endsAt.getTime()) || endsAt <= startsAt)
    return jsonError("End time must be after start time.");
  const facility = await db.facility.findUnique({ where: { id: String(body.facilityId) } });
  if (!facility || !facility.published) return jsonError("Facility not found.", 404);

  const booking = await db.$transaction(async (tx) => {
    const clash = await tx.booking.findFirst({
      where: {
        facilityId: facility.id,
        status: "confirmed",
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
    });
    if (clash) throw new Error("CONFLICT");
    return tx.booking.create({
      data: {
        facilityId: facility.id,
        userId: session.id,
        userName: session.name,
        title: String(body.title ?? ""),
        startsAt,
        endsAt,
        status: "confirmed",
      },
    });
  }).catch((e) => {
    if (e instanceof Error && e.message === "CONFLICT") return null;
    throw e;
  });
  if (!booking)
    return jsonError("That time is already booked for this facility.", 409);
  await notifyUser(session.id, "Booking confirmed", `${facility.name} booked.`, "/booking");
  await logActivity(session, "booking.create", facility.name);
  return Response.json({ ok: true, booking });
}

export async function DELETE(req: Request) {
  const guard = await featureGuard("booking");
  if (guard) return guard;
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  const booking = await db.booking.findUnique({ where: { id: String(body?.id ?? "") } });
  if (!booking) return jsonError("Booking not found.", 404);
  if (booking.userId !== session.id && session.role !== "admin" && session.role !== "moderator")
    return jsonError("Not your booking.", 403);
  await db.booking.update({ where: { id: booking.id }, data: { status: "cancelled" } });
  return Response.json({ ok: true });
}
