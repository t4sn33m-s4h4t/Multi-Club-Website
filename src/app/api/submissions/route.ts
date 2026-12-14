import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const guard = await featureGuard("submissions");
  if (guard) return guard;
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const url = new URL(req.url);
  const registrationId = url.searchParams.get("registrationId") ?? "";
  const submissions = await db.submission.findMany({
    where: { userId: session.id, ...(registrationId ? { registrationId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  // Segments this user can still submit to (for the public page form).
  const registrations = await db.registration.findMany({
    where: { userId: session.id, segment: { submissionEnabled: true } },
    include: { segment: { include: { event: true } } },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({
    submissions,
    registrations: registrations.map((r) => ({
      id: r.id,
      teamName: r.teamName,
      segmentId: r.segmentId,
      segmentTitle: r.segment.titleEn,
      eventTitle: r.segment.event.titleEn,
      submissionDeadline: r.segment.submissionDeadline,
    })),
  });
}

export async function POST(req: Request) {
  const guard = (await featureGuard("submissions")) ?? (await featureGuard("events"));
  if (guard) return guard;
  if (!rateLimit(`submission:${clientIp(req)}`, 30, 60_000)) return jsonError("Too many attempts", 429);
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  if (!body?.registrationId) return jsonError("Registration required.");
  const title = String(body.title ?? "").trim();
  const fileUrl = String(body.fileUrl ?? "").trim();
  const linkUrl = String(body.linkUrl ?? "").trim();
  if (!title) return jsonError("Give your submission a title.");
  if (!fileUrl && !linkUrl) return jsonError("Add a file URL or a link to your work.");
  for (const url of [fileUrl, linkUrl]) {
    if (url && !/^(https?:\/\/|\/uploads\/)/.test(url))
      return jsonError("Links must start with http:// or https://");
  }
  const registration = await db.registration.findUnique({
    where: { id: String(body.registrationId) },
    include: { segment: true },
  });
  if (!registration || registration.userId !== session.id)
    return jsonError("Registration not found.", 404);
  if (!registration.segment.submissionEnabled)
    return jsonError("Submissions are not open for this segment.");
  const deadline = registration.segment.submissionDeadline;
  if (deadline && deadline < new Date()) return jsonError("The submission deadline has passed.");
  const submission = await db.submission.create({
    data: {
      registrationId: registration.id,
      segmentId: registration.segmentId,
      userId: session.id,
      title, fileUrl, linkUrl,
      note: String(body.note ?? ""),
    },
  });
  return Response.json({ ok: true, submission });
}
