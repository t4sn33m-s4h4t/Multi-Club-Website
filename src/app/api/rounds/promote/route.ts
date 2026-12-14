import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { notifyUsers } from "@/lib/notify";
import { jsonError, logActivity } from "@/lib/util";

export async function POST(req: Request) {
  const guard = await featureGuard("events");
  if (guard) return guard;
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  const action = String(body?.action ?? "");
  if (!body?.segmentId || !Array.isArray(body.registrationIds) || body.registrationIds.length === 0)
    return jsonError("Segment and at least one registration are required.");
  if (action !== "promote" && action !== "eliminate")
    return jsonError("Action must be promote or eliminate.");
  const segment = await db.segment.findUnique({ where: { id: String(body.segmentId) } });
  if (!segment) return jsonError("Segment not found.", 404);
  const ids = body.registrationIds.map(String);
  const registrations = await db.registration.findMany({
    where: { id: { in: ids }, segmentId: segment.id },
  });
  if (registrations.length === 0) return jsonError("No matching registrations in this segment.", 404);

  let maxRound = segment.currentRound;
  for (const reg of registrations) {
    if (action === "promote") {
      const nextRound = reg.round + 1;
      maxRound = Math.max(maxRound, nextRound);
      await db.registration.update({
        where: { id: reg.id },
        data: { round: nextRound, roundStatus: "promoted" },
      });
    } else {
      await db.registration.update({
        where: { id: reg.id },
        data: { roundStatus: "eliminated" },
      });
    }
  }
  if (action === "promote" && maxRound !== segment.currentRound)
    await db.segment.update({ where: { id: segment.id }, data: { currentRound: maxRound } });
  await notifyUsers(
    registrations.map((r) => r.userId),
    action === "promote" ? `Promoted: ${segment.titleEn}` : `Round result: ${segment.titleEn}`,
    action === "promote"
      ? "You have moved to the next round. Check your profile for details."
      : "Thank you for taking part. You did not move to the next round this time.",
    "/profile"
  );
  await logActivity(session, `rounds.${action}`, `${segment.titleEn}: ${registrations.length}`);
  return Response.json({ ok: true, updated: registrations.length, currentRound: maxRound });
}
