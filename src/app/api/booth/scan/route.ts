import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError, logActivity } from "@/lib/util";
import { featureGuard } from "@/lib/features";

export async function POST(req: Request) {
  const guard = (await featureGuard("booth")) ?? (await featureGuard("events"));
  if (guard) return guard;
  const session = await requireUser(["booth", "admin", "moderator"]);
  if (!session) return jsonError("Booth login required.", 403);
  const body = await req.json().catch(() => null);
  const code = String(body?.code ?? "").trim().toUpperCase();
  if (!code) return jsonError("Entry code required.");
  const registration = await db.registration.findUnique({
    where: { entryCode: code },
    include: { user: true, segment: { include: { event: true } } },
  });
  if (!registration) return jsonError("Invalid entry code.", 404);
  if (registration.enteredAt)
    return Response.json({
      ok: false, alreadyEntered: true, enteredAt: registration.enteredAt,
      name: registration.user.name, segment: registration.segment.titleEn,
      message: "Already entered. Entry works only once.",
    }, { status: 409 });
  await db.registration.update({
    where: { id: registration.id },
    data: { enteredAt: new Date() },
  });
  await logActivity(session, "booth.entry", `${registration.user.name} - ${registration.segment.titleEn}`);
  return Response.json({
    ok: true, name: registration.user.name,
    teamName: registration.teamName,
    segment: registration.segment.titleEn,
    event: registration.segment.event.titleEn,
    paymentStatus: registration.paymentStatus,
    message: "Entry confirmed.",
  });
}
