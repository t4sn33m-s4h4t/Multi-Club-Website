import Link from "next/link";
import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
import { requireFeature } from "@/lib/features";

export const dynamic = "force-dynamic";
export const metadata = { title: "Events" };

export default async function EventsPage() {
  await requireFeature("events");
  const lang = await getLang();
  const events = await db.event.findMany({
    where: { published: true },
    orderBy: { startDate: "desc" },
    include: { segments: { where: { hidden: false } } },
  });
  return (
    <div className="py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{t(lang, "events")}</h1>
        <a href="/api/calendar/feed.ics" className="btn-outline px-4 py-2 text-sm">Subscribe (.ics)</a>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <Link key={event.id} href={`/events/${event.id}`} className="card overflow-hidden">
            {event.bannerUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.bannerUrl} alt="" className="h-40 w-full object-cover" />
            )}
            <div className="p-5">
              <h2 className="font-bold">{pick(lang, event.titleEn, event.titleBn)}</h2>
              <p className="mt-1 line-clamp-2 text-sm" style={{ color: "var(--color-muted)" }}>
                {pick(lang, event.descriptionEn, event.descriptionBn)}
              </p>
              <p className="mt-3 text-sm font-medium">
                {event.startDate ? event.startDate.toLocaleDateString() : ""}
                {event.location ? ` · ${event.location}` : ""}
              </p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>{event.segments.length} segment(s){event.prizePool > 0 ? ` · Prize pool ${event.prizePool}` : ""}{event.venueName ? ` · ${event.venueName}` : ""}</p>
            </div>
          </Link>
        ))}
        {events.length === 0 && <p>{t(lang, "noResults")}</p>}
      </div>
    </div>
  );
}
