import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
export const dynamic = "force-dynamic";
export const metadata = { title: "Club Directory" };
export default async function ClubsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requireFeature("clubDirectory");
  const { category = "" } = await searchParams;
  const entries = await db.clubDirectoryEntry.findMany({ where: { published: true },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { clubName: "asc" }] });
  const categories = [...new Set(entries.map((e) => e.category).filter(Boolean))];
  const visible = category ? entries.filter((e) => e.category === category) : entries;
  const groups = new Map<string, typeof visible>();
  for (const e of visible) groups.set(e.category || "Clubs", [...(groups.get(e.category || "Clubs") || []), e]);
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Club Directory</h1>
      {categories.length > 1 && (
        <form className="mt-4 flex gap-2" action="/clubs">
          <select className="input max-w-[240px]" name="category" defaultValue={category}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn px-4 py-2 text-sm">Filter</button>
        </form>
      )}
      {[...groups.entries()].map(([cat, list]) => (
        <section key={cat} className="mt-8">
          <h2 className="text-2xl font-bold">{cat}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((e) => (
              <div key={e.id} className="card p-5">
                {e.logoUrl && /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={e.logoUrl} alt={e.clubName} className="mb-3 h-16 w-16 rounded object-cover" />}
                <p className="font-bold">{e.clubName}</p>
                {e.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{e.description}</p>}
                {e.contactEmail && <p className="mt-1 text-sm">{e.contactEmail}</p>}
                {e.websiteUrl && <a href={e.websiteUrl} target="_blank" rel="noreferrer" className="btn-outline mt-3 px-3 py-1.5 text-sm">Visit website</a>}
              </div>
            ))}
          </div>
        </section>
      ))}
      {entries.length === 0 && <p className="mt-6">No clubs listed yet.</p>}
    </div>
  );
}
