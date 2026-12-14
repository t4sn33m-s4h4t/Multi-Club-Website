import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, logActivity } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const guard = await featureGuard("liveTimeline");
  if (guard) return guard;
  const url = new URL(req.url);
  const eventId = url.searchParams.get("eventId") ?? "";
  const updates = await db.liveUpdate.findMany({
    where: eventId ? { eventId } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return Response.json({ updates });
}

export async function POST(req: Request) {
  const guard = await featureGuard("liveTimeline");
  if (guard) return guard;
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.title || !String(body.title).trim()) return jsonError("Title required.");
  const update = await db.liveUpdate.create({
    data: {
      eventId: String(body.eventId ?? ""),
      title: String(body.title).trim(),
      body: String(body.body ?? ""),
      createdBy: session.name,
    },
  });
  await logActivity(session, "live.post", update.title);
  return Response.json({ ok: true, update });
}
