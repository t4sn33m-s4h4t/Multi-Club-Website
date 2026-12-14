import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError, logActivity, parseJson } from "@/lib/util";
import { featureGuard } from "@/lib/features";

export async function GET() {
  const guard = await featureGuard("judges");
  if (guard) return guard;
  const session = await requireUser(["judge", "admin"]);
  if (!session) return jsonError("Judge login required.", 403);
  const judge = await db.user.findUnique({ where: { id: session.id } });
  const assigned = parseJson<string[]>(judge?.judgeSegments, []);
  const segments = await db.segment.findMany({
    where: session.role === "admin" || assigned.length === 0 ? {} : { id: { in: assigned } },
    include: {
      event: true,
      registrations: { include: { user: true }, orderBy: { createdAt: "asc" } },
      scores: true,
    },
    orderBy: { titleEn: "asc" },
  });
  const submissions = await db.submission.findMany({
    where: { segmentId: { in: segments.map((x) => x.id) } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return Response.json({ segments, submissions });
}

export async function POST(req: Request) {
  const guard = await featureGuard("judges");
  if (guard) return guard;
  const session = await requireUser(["judge", "admin"]);
  if (!session) return jsonError("Judge login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.segmentId || !body?.registrationId || body?.points === undefined)
    return jsonError("Segment, registration and points are required.");
  const judge = await db.user.findUnique({ where: { id: session.id } });
  const assigned = parseJson<string[]>(judge?.judgeSegments, []);
  if (session.role === "judge" && assigned.length > 0 && !assigned.includes(String(body.segmentId)))
    return jsonError("You are not assigned to this segment.", 403);
  const score = await db.score.upsert({
    where: {
      segmentId_registrationId_judgeId: {
        segmentId: String(body.segmentId),
        registrationId: String(body.registrationId),
        judgeId: session.id,
      },
    },
    update: { points: Number(body.points), note: String(body.note ?? "") },
    create: {
      segmentId: String(body.segmentId),
      registrationId: String(body.registrationId),
      judgeId: session.id,
      points: Number(body.points),
      note: String(body.note ?? ""),
    },
  });
  await logActivity(session, "judge.score", `${body.registrationId}: ${body.points}`);
  return Response.json({ ok: true, score });
}
