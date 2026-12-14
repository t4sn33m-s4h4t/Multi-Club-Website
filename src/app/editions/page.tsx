import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Editions" };
export default async function EditionsPage() {
  await requireFeature("editions");
  const lang = await getLang();
  const editions = await db.event.findMany({
    where: { isEdition: true, published: true },
    orderBy: [{ editionYear: "desc" }, { startDate: "desc" }],
    include: { segments: { where: { hidden: false } } },
  });
  const current = editions.filter((e) => !e.archived);
  const archived = editions.filter((e) => e.archived);
  const render = (list: typeof editions) => (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((event) => (
        <Link key={event.id} href={`/editions/${event.id}`} className="card overflow-hidden">
          {event.bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.bannerUrl} alt="" className="h-40 w-full object-cover" />
          )}
          <div className="p-5">
            <p className="text-sm font-bold uppercase tracking-wide" style={{ color: "var(--color-primary)" }}>
              {event.editionLabel || event.editionYear || ""}
            </p>
            <h2 className="font-bold">{pick(lang, event.titleEn, event.titleBn)}</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
              {event.startDate ? event.startDate.toLocaleDateString() : ""}
              {event.venueName || event.location ? ` · ${event.venueName || event.location}` : ""}
              {` · ${event.segments.length} segment(s)`}
            </p>
          </div>
        </Link>
      ))}
      {list.length === 0 && <p>Nothing here yet.</p>}
    </div>
  );
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Festival Editions</h1>
      <h2 className="mt-8 text-2xl font-bold">Current edition</h2>
      {render(current)}
      <h2 className="mt-10 text-2xl font-bold">Past editions</h2>
      {render(archived)}
    </div>
  );
}
