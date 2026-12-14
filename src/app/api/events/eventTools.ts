import { db } from "@/lib/db";

/** Clone an event with its segments and add-ons. Returns new event id. */
export async function cloneEvent(
  sourceId: string,
  overrides: {
    titleSuffix?: string;
    published?: boolean;
    startDate?: Date | null;
    endDate?: Date | null;
    parentEventId?: string;
    recurrence?: string;
    deadlineShiftMs?: number;
  } = {}
): Promise<string | null> {
  const source = await db.event.findUnique({
    where: { id: sourceId },
    include: { segments: true },
  });
  if (!source) return null;
  const addons = await db.segmentAddon.findMany({
    where: { OR: [{ eventId: source.id }, { segmentId: { in: source.segments.map((s) => s.id) } }] },
  });
  const shift = overrides.deadlineShiftMs ?? 0;
  const shiftDate = (d: Date | null) => (d && shift ? new Date(d.getTime() + shift) : d);

  return db.$transaction(async (tx) => {
    const created = await tx.event.create({
      data: {
        titleEn: source.titleEn + (overrides.titleSuffix ?? ""),
        titleBn: source.titleBn,
        descriptionEn: source.descriptionEn,
        descriptionBn: source.descriptionBn,
        bannerUrl: source.bannerUrl,
        location: source.location,
        startDate: overrides.startDate !== undefined ? overrides.startDate : source.startDate,
        endDate: overrides.endDate !== undefined ? overrides.endDate : source.endDate,
        published: overrides.published !== undefined ? overrides.published : source.published,
        venueName: source.venueName,
        venueAddress: source.venueAddress,
        venueMapUrl: source.venueMapUrl,
        prizePool: source.prizePool,
        recurrence: overrides.recurrence !== undefined ? overrides.recurrence : "",
        recurrenceUntil: null,
        parentEventId: overrides.parentEventId ?? "",
        editionLabel: source.editionLabel,
        editionYear: source.editionYear,
        isEdition: source.isEdition,
        archived: source.archived,
      },
    });
    const segmentMap = new Map<string, string>();
    for (const seg of source.segments) {
      const copy = await tx.segment.create({
        data: {
          eventId: created.id,
          titleEn: seg.titleEn, titleBn: seg.titleBn,
          descriptionEn: seg.descriptionEn, descriptionBn: seg.descriptionBn,
          type: seg.type, fee: seg.fee, seatLimit: seg.seatLimit,
          minTeamSize: seg.minTeamSize, maxTeamSize: seg.maxTeamSize,
          deadline: shiftDate(seg.deadline),
          customFields: seg.customFields,
          registrationOpen: seg.registrationOpen,
          categoryFees: seg.categoryFees,
          allowedCategories: seg.allowedCategories,
          bundleGroup: seg.bundleGroup, bundleFee: seg.bundleFee,
          accessCode: seg.accessCode, hidden: seg.hidden,
          waiverText: seg.waiverText,
          submissionEnabled: seg.submissionEnabled,
          submissionDeadline: shiftDate(seg.submissionDeadline),
          roundsEnabled: seg.roundsEnabled,
          currentRound: 1,
        },
      });
      segmentMap.set(seg.id, copy.id);
    }
    for (const addon of addons) {
      await tx.segmentAddon.create({
        data: {
          segmentId: addon.segmentId ? segmentMap.get(addon.segmentId) ?? "" : "",
          eventId: created.id,
          nameEn: addon.nameEn, nameBn: addon.nameBn,
          price: addon.price, variants: addon.variants,
          stock: addon.stock, active: addon.active,
        },
      });
    }
    return created.id;
  });
}

export function icalEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
export function icalDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
export function icalEvent(uid: string, title: string, start: Date, end: Date | null, location: string, description: string): string {
  const lines = [
    "BEGIN:VEVENT",
    `UID:${uid}@multi-club-website`,
    `DTSTAMP:${icalDate(new Date())}`,
    `DTSTART:${icalDate(start)}`,
    `DTEND:${icalDate(end && end > start ? end : new Date(start.getTime() + 60 * 60 * 1000))}`,
    `SUMMARY:${icalEscape(title)}`,
  ];
  if (location) lines.push(`LOCATION:${icalEscape(location)}`);
  if (description) lines.push(`DESCRIPTION:${icalEscape(description)}`);
  lines.push("END:VEVENT");
  return lines.join("\r\n");
}
export function icalCalendar(events: string[], name = "Club Events"): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Multi Club Website//Events//EN",
    `X-WR-CALNAME:${icalEscape(name)}`, ...events, "END:VCALENDAR", ""].join("\r\n");
}
export function googleCalendarUrl(title: string, start: Date, end: Date | null, location: string, details: string): string {
  const fmt = (d: Date) => icalDate(d);
  const params = new URLSearchParams({
    action: "TEMPLATE", text: title,
    dates: `${fmt(start)}/${fmt(end && end > start ? end : new Date(start.getTime() + 3600000))}`,
    details, location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
