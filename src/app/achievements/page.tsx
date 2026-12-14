import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Achievements" };
export default async function AchievementsPage() {
  await requireFeature("achievements");
  const lang = await getLang();
  const items = await db.achievement.findMany({ orderBy: [{ year: "desc" }, { sortOrder: "asc" }] });
  const byYear = new Map<string, typeof items>();
  for (const a of items) {
    const key = a.year ? String(a.year) : "Undated";
    byYear.set(key, [...(byYear.get(key) || []), a]);
  }
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Achievements</h1>
      {[...byYear.entries()].map(([year, list]) => (
        <section key={year} className="mt-8">
          <h2 className="text-2xl font-bold">{year}</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((a) => (
              <div key={a.id} className="card p-5">
                {a.imageUrl && /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={a.imageUrl} alt={a.titleEn} className="mb-3 h-40 w-full rounded object-cover" />}
                <p className="font-bold">{pick(lang, a.titleEn, a.titleBn)}</p>
                {a.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{a.description}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}
      {items.length === 0 && <p className="mt-6">Achievements will appear here.</p>}
    </div>
  );
}
