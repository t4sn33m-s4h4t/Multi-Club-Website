import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { jsonError, parseJson, rateLimit, clientIp } from "@/lib/util";

/** Reveal hidden segment(s) of an event to someone holding the access code. */
export async function POST(req: Request) {
  const guard = await featureGuard("events");
  if (guard) return guard;
  if (!rateLimit(`hidden:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts", 429);
  const body = await req.json().catch(() => null);
  if (!body?.eventId || !body?.accessCode) return jsonError("Event and access code required.");
  const segments = await db.segment.findMany({
    where: { eventId: String(body.eventId), hidden: true, accessCode: String(body.accessCode) },
    include: { _count: { select: { registrations: true } } },
  });
  if (segments.length === 0) return jsonError("That access code did not match any hidden segment.", 404);
  const addons = await db.segmentAddon.findMany({
    where: {
      active: true,
      OR: [
        { segmentId: { in: segments.map((s) => s.id) } },
        { segmentId: "", eventId: String(body.eventId) },
        { segmentId: "", eventId: "" },
      ],
    },
  });
  return Response.json({
    ok: true,
    segments: segments.map((s) => ({
      id: s.id, titleEn: s.titleEn, titleBn: s.titleBn,
      descriptionEn: s.descriptionEn, descriptionBn: s.descriptionBn,
      type: s.type, fee: s.fee, seatLimit: s.seatLimit,
      minTeamSize: s.minTeamSize, maxTeamSize: s.maxTeamSize,
      deadline: s.deadline, registrationOpen: s.registrationOpen,
      registrations: s._count.registrations,
      customFields: parseJson(s.customFields, []),
      categoryFees: parseJson(s.categoryFees, []),
      allowedCategories: parseJson(s.allowedCategories, []),
      bundleGroup: s.bundleGroup, bundleFee: s.bundleFee,
      waiverText: s.waiverText,
      addons: addons
        .filter((a) => a.segmentId === s.id || a.segmentId === "")
        .map((a) => ({ id: a.id, nameEn: a.nameEn, price: a.price, variants: parseJson<string[]>(a.variants, []), stock: a.stock })),
    })),
  });
}
