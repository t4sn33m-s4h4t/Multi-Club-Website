import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { getSession } from "@/lib/auth";
import { t, pick } from "@/lib/i18n";
import { parseJson } from "@/lib/util";
import { googleCalendarUrl } from "@/app/api/events/eventTools";
import Countdown from "./Countdown";
import HiddenSegments from "./HiddenSegments";
import SegmentRegister from "./SegmentRegister";

export default async function EventDetailView({ id }: { id: string }) {
  const lang = await getLang();
  const session = await getSession();
  const event = await db.event.findUnique({
    where: { id },
    include: { segments: { include: { _count: { select: { registrations: true } } } } },
  });
  if (!event || !event.published) notFound();
  const visibleSegments = event.segments.filter((s) => !s.hidden);
  const hasHidden = event.segments.some((s) => s.hidden);
  const addons = await db.segmentAddon.findMany({
    where: {
      active: true,
      OR: [{ segmentId: { in: visibleSegments.map((s) => s.id) } },
           { segmentId: "", eventId: event.id }, { segmentId: "", eventId: "" }],
    },
  });
  const venueText = [event.venueName, event.venueAddress].filter(Boolean).join(", ") || event.location;
  const mapEmbed = event.venueMapUrl.includes("/maps/embed") || event.venueMapUrl.includes("output=embed")
    ? event.venueMapUrl : "";
  const mapLink = event.venueMapUrl ||
    (venueText ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueText)}` : "");

  return (
    <div className="py-10">
      {event.bannerUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={event.bannerUrl} alt="" className="mb-6 h-64 w-full rounded object-cover" />
      )}
      {event.editionLabel && <p className="font-bold uppercase tracking-wide" style={{ color: "var(--color-primary)" }}>{event.editionLabel}</p>}
      <h1 className="text-3xl font-bold">{pick(lang, event.titleEn, event.titleBn)}</h1>
      <p className="mt-2 font-medium">
        {event.startDate ? event.startDate.toLocaleDateString() : ""}
        {event.endDate ? ` - ${event.endDate.toLocaleDateString()}` : ""}
        {venueText ? ` · ${venueText}` : ""}
      </p>
      {event.prizePool > 0 && <p className="mt-2 text-lg font-bold">Prize pool: {event.prizePool}</p>}
      {event.startDate && event.startDate > new Date() && (
        <div className="mt-5"><Countdown targetIso={event.startDate.toISOString()} /></div>
      )}
      {event.startDate && (
        <div className="mt-5 flex flex-wrap gap-2">
          <a className="btn-outline px-4 py-2 text-sm" target="_blank" rel="noreferrer"
            href={googleCalendarUrl(event.titleEn, event.startDate, event.endDate, venueText, event.descriptionEn)}>
            Add to Google Calendar
          </a>
          <a className="btn-outline px-4 py-2 text-sm" href={`/api/calendar/event/${event.id}.ics`}>
            Download .ics
          </a>
          <a className="btn-outline px-4 py-2 text-sm" href="/api/calendar/feed.ics">All events (.ics feed)</a>
        </div>
      )}
      <div className="prose-club mt-4 max-w-3xl">
        {pick(lang, event.descriptionEn, event.descriptionBn).split("\n").map((line, i) => <p key={i}>{line}</p>)}
      </div>
      {venueText && (
        <section className="card mt-6 max-w-3xl p-5">
          <h2 className="font-bold">Venue</h2>
          <p className="mt-1">{venueText}</p>
          {mapLink && <a className="mt-2 inline-block font-semibold underline" href={mapLink} target="_blank" rel="noreferrer">Open in Maps</a>}
          {mapEmbed && (
            <iframe title="Venue map" src={mapEmbed} className="mt-3 h-72 w-full rounded" loading="lazy" />
          )}
        </section>
      )}

      <h2 className="mt-10 text-2xl font-bold">Segments</h2>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {visibleSegments.map((segment) => {
          const seatsLeft = segment.seatLimit > 0 ? segment.seatLimit - segment._count.registrations : null;
          const closed = !segment.registrationOpen ||
            (segment.deadline ? segment.deadline < new Date() : false) ||
            (seatsLeft !== null && seatsLeft <= 0);
          const categoryFees = parseJson<{ category: string; fee: number }[]>(segment.categoryFees, []);
          return (
            <div key={segment.id} className="space-y-3">
              <div className="card p-5">
                <h3 className="font-bold">{pick(lang, segment.titleEn, segment.titleBn)}</h3>
                <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
                  {pick(lang, segment.descriptionEn, segment.descriptionBn)}
                </p>
                <ul className="mt-3 space-y-1 text-sm font-medium">
                  <li>{segment.type === "team" ? `${t(lang, "team")} (${segment.minTeamSize}-${segment.maxTeamSize})` : t(lang, "solo")}</li>
                  <li>{t(lang, "fee")}: {segment.fee === 0 ? t(lang, "free") : segment.fee}
                    {categoryFees.map((c) => <span key={c.category}> · {c.category}: {c.fee}</span>)}</li>
                  {segment.bundleGroup && segment.bundleFee > 0 &&
                    <li>Bundle ({segment.bundleGroup}): together at most {segment.bundleFee}</li>}
                  {segment.deadline && <li>{t(lang, "deadline")}: {segment.deadline.toLocaleDateString()}</li>}
                  {segment.roundsEnabled && <li>Multi-round · currently round {segment.currentRound}</li>}
                  {segment.submissionEnabled && <li>Online submissions open{segment.submissionDeadline ? ` until ${segment.submissionDeadline.toLocaleDateString()}` : ""}</li>}
                  {seatsLeft !== null && <li>{seatsLeft > 0 ? `${seatsLeft} ${t(lang, "seatsLeft")}` : t(lang, "full")}</li>}
                </ul>
              </div>
              {closed ? <p className="card p-4 font-medium">Registration closed.</p> : (
                <SegmentRegister
                  loggedIn={Boolean(session)}
                  segment={{
                    id: segment.id,
                    title: pick(lang, segment.titleEn, segment.titleBn),
                    type: segment.type, fee: segment.fee,
                    minTeamSize: segment.minTeamSize, maxTeamSize: segment.maxTeamSize,
                    customFields: parseJson(segment.customFields, []),
                    categoryFees,
                    allowedCategories: parseJson<string[]>(segment.allowedCategories, []),
                    bundleGroup: segment.bundleGroup, bundleFee: segment.bundleFee,
                    waiverText: segment.waiverText,
                    needsAccessCode: Boolean(segment.accessCode),
                    addons: addons
                      .filter((a) => a.segmentId === segment.id || a.segmentId === "")
                      .map((a) => ({ id: a.id, nameEn: a.nameEn, price: a.price, variants: parseJson<string[]>(a.variants, []), stock: a.stock })),
                  }}
                />
              )}
            </div>
          );
        })}
        {visibleSegments.length === 0 && <p>No public segments yet.</p>}
      </div>
      {hasHidden && <HiddenSegments eventId={event.id} loggedIn={Boolean(session)} />}
    </div>
  );
}
