import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { icalCalendar, icalEvent } from "../../events/eventTools";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await featureGuard("events");
  if (guard) return guard;
  const events = await db.event.findMany({
    where: { published: true, startDate: { not: null } },
    orderBy: { startDate: "asc" },
  });
  const schedule = await db.scheduleItem.findMany({
    orderBy: { startsAt: "asc" },
    include: { segment: { include: { event: true } } },
  });
  const items = [
    ...events.map((e) => icalEvent(`event-${e.id}`, e.titleEn, e.startDate!, e.endDate,
      e.venueName || e.location, e.descriptionEn)),
    ...schedule
      .filter((s) => !s.segment || s.segment.event.published)
      .map((s) => icalEvent(`schedule-${s.id}`,
        s.segment ? `${s.titleEn} (${s.segment.titleEn})` : s.titleEn,
        s.startsAt, s.endsAt, s.venue, "")),
  ];
  return new Response(icalCalendar(items), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="club-events.ics"' },
  });
}
