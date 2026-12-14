import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, logActivity } from "@/lib/util";
import { cloneEvent } from "../eventTools";

export async function POST(req: Request) {
  const guard = await featureGuard("events");
  if (guard) return guard;
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.eventId) return jsonError("Event ID required.");
  const newId = await cloneEvent(String(body.eventId), { titleSuffix: " (Copy)", published: false });
  if (!newId) return jsonError("Event not found.", 404);
  await logActivity(session, "event.clone", `${body.eventId} -> ${newId}`);
  return Response.json({ ok: true, eventId: newId });
}
