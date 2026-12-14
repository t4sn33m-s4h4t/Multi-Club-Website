import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature, featureOn } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Legacy" };
export default async function LegacyPage() {
  await requireFeature("legacy");
  const lang = await getLang();
  const [past, achievements, showAchievements] = await Promise.all([
    db.committeeMember.findMany({ where: { isPast: true }, orderBy: [{ year: "desc" }, { sortOrder: "asc" }] }),
    db.achievement.findMany({ orderBy: [{ year: "desc" }, { sortOrder: "asc" }], take: 6 }),
    featureOn("achievements"),
  ]);
  const byYear = new Map<string, typeof past>();
  for (const m of past) {
    const key = m.year ? String(m.year) : m.termLabel || "Earlier years";
    byYear.set(key, [...(byYear.get(key) || []), m]);
  }
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Legacy and Past Committees</h1>
      <p className="mt-1" style={{ color: "var(--color-muted)" }}>The people who built this club, year by year.</p>
      {[...byYear.entries()].map(([year, list]) => (
        <section key={year} className="mt-8">
          <h2 className="text-2xl font-bold">{year}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((m) => (
              <div key={m.id} className="card p-4">
                <p className="font-bold">{m.name}</p>
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>{m.designation}{m.termLabel && m.year ? ` · ${m.termLabel}` : ""}</p>
                {m.bio && <p className="mt-1 text-sm">{m.bio}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}
      {past.length === 0 && <p className="mt-6">Past committee members will appear here.</p>}
      {showAchievements && achievements.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">Achievements</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((a) => (
              <div key={a.id} className="card p-4">
                <p className="font-bold">{pick(lang, a.titleEn, a.titleBn)}{a.year ? ` (${a.year})` : ""}</p>
                {a.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{a.description}</p>}
              </div>
            ))}
          </div>
          <Link href="/achievements" className="btn-outline mt-4 px-4 py-2 text-sm">See all achievements</Link>
        </section>
      )}
    </div>
  );
}
