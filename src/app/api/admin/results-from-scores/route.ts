import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { jsonError, logActivity } from "@/lib/util";

/** Calculate ranking from judge scores and publish results. */
export async function POST(req: Request) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.segmentId) return jsonError("Segment required.");
  const segment = await db.segment.findUnique({
    where: { id: String(body.segmentId) },
    include: { registrations: { include: { user: true } }, scores: true },
  });
  if (!segment) return jsonError("Segment not found.", 404);
  if (segment.scores.length === 0) return jsonError("No scores entered yet.");

  const totals = new Map<string, number>();
  for (const score of segment.scores)
    totals.set(score.registrationId, (totals.get(score.registrationId) ?? 0) + score.points);

  const ranked = segment.registrations
    .filter((r) => totals.has(r.id))
    .sort((a, b) => (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0));

  await db.result.deleteMany({ where: { segmentId: segment.id } });
  const results = [];
  for (let i = 0; i < ranked.length; i++) {
    const r = ranked[i];
    results.push(
      await db.result.create({
        data: {
          segmentId: segment.id,
          registrationId: r.id,
          position: i + 1,
          winnerName: r.teamName || r.user.name,
          prize: i === 0 ? "Champion" : i === 1 ? "Runner-up" : i === 2 ? "Second runner-up" : "",
          published: true,
        },
      })
    );
    await sendMail({
      to: r.user.email,
      subject: `Results published: ${segment.titleEn}`,
      text: `Hello ${r.user.name}, results for ${segment.titleEn} are published. Your position: ${i + 1}.`,
    }).catch(() => null);
  }
  await logActivity(session, "results.publishFromScores", segment.titleEn);
  return Response.json({ ok: true, results });
}
