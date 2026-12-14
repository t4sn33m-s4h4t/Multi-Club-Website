import { db } from "@/lib/db";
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
  const event = await db.event.findUnique({ where: { id: String(body.eventId) } });
  if (!event) return jsonError("Event not found.", 404);
  if (!event.startDate) return jsonError("Set a start date first.");
  if (event.recurrence !== "weekly" && event.recurrence !== "monthly")
    return jsonError("Set recurrence to weekly or monthly first.");
  if (!event.recurrenceUntil) return jsonError("Set a repeat-until date first.");

  const duration = event.endDate && event.endDate > event.startDate
    ? event.endDate.getTime() - event.startDate.getTime() : 0;
  const existing = await db.event.findMany({
    where: { parentEventId: event.id },
    select: { startDate: true },
  });
  const existingTimes = new Set(existing.map((e) => e.startDate?.getTime()));
  const created: string[] = [];
  let cursor = new Date(event.startDate);
  for (let i = 0; i < 52; i++) {
    const next = new Date(cursor);
    if (event.recurrence === "weekly") next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1);
    if (next > event.recurrenceUntil) break;
    cursor = next;
    if (existingTimes.has(next.getTime())) continue;
    const id = await cloneEvent(event.id, {
      published: event.published,
      startDate: next,
      endDate: duration ? new Date(next.getTime() + duration) : null,
      parentEventId: event.id,
      recurrence: "",
      deadlineShiftMs: next.getTime() - event.startDate.getTime(),
    });
    if (id) created.push(id);
  }
  await logActivity(session, "event.recurrence", `${event.titleEn}: ${created.length} occurrence(s)`);
  return Response.json({ ok: true, created: created.length, eventIds: created });
}
