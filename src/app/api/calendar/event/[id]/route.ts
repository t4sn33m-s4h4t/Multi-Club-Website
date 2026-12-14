import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
import { icalCalendar, icalEvent } from "../../../events/eventTools";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await featureGuard("events");
  if (guard) return guard;
  // URL is /api/calendar/event/<id>.ics - the param captures "<id>.ics".
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId).replace(/\.ics$/, "");
  const event = await db.event.findUnique({ where: { id } });
  if (!event || !event.published) return jsonError("Event not found.", 404);
  if (!event.startDate) return jsonError("This event has no start date yet.");
  const schedule = await db.scheduleItem.findMany({
    where: { segment: { eventId: id } },
    orderBy: { startsAt: "asc" },
    include: { segment: true },
  });
  const items = [
    icalEvent(`event-${event.id}`, event.titleEn, event.startDate, event.endDate,
      event.venueName || event.location, event.descriptionEn),
    ...schedule.map((s) => icalEvent(`schedule-${s.id}`, `${s.titleEn} (${s.segment!.titleEn})`,
      s.startsAt, s.endsAt, s.venue, "")),
  ];
  return new Response(icalCalendar(items, event.titleEn), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="event-${event.id}.ics"` },
  });
}
