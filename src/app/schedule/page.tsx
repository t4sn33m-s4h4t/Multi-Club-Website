import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Schedule" };
export default async function SchedulePage() {
  await requireFeature("events");
  const lang = await getLang();
  const items = await db.scheduleItem.findMany({
    where: { OR: [{ segmentId: null }, { segment: { event: { published: true }, hidden: false } }] },
    orderBy: { startsAt: "asc" },
    include: { segment: { include: { event: true } } },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "schedule")}</h1>
      <div className="mt-6 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{pick(lang, item.titleEn, item.titleBn)}</p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                {item.segment ? `${item.segment.event.titleEn} · ${item.segment.titleEn}` : ""}
                {item.venue ? ` · ${item.venue}` : ""}
              </p>
            </div>
            <p className="font-medium">
              {item.startsAt.toLocaleString()}
              {item.endsAt ? ` - ${item.endsAt.toLocaleTimeString()}` : ""}
            </p>
          </div>
        ))}
        {items.length === 0 && <p>{t(lang, "noResults")}</p>}
      </div>
    </div>
  );
}
