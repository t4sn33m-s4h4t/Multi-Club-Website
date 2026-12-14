import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { t } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Results" };
export default async function ResultsPage() {
  await requireFeature("events");
  const lang = await getLang();
  const results = await db.result.findMany({
    where: { published: true },
    orderBy: [{ segmentId: "asc" }, { position: "asc" }],
    include: { segment: { include: { event: true } }, registration: { select: { round: true, roundStatus: true, teamName: true } } },
  });
  const groups = new Map<string, typeof results>();
  for (const r of results) {
    const key = `${r.segment.event.titleEn} - ${r.segment.titleEn}${r.segment.roundsEnabled ? ` (round ${r.segment.currentRound})` : ""}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "results")}</h1>
      {[...groups.entries()].map(([title, rows]) => (
        <section key={title} className="mt-8">
          <h2 className="text-xl font-bold">{title}</h2>
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
                <th className="p-3">Position</th><th className="p-3">Winner</th><th className="p-3">Round</th><th className="p-3">Prize</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b last:border-0" style={{ borderColor: "var(--color-line)" }}>
                    <td className="p-3 font-bold">{r.position}</td>
                    <td className="p-3">{r.winnerName || r.registration?.teamName || ""}</td>
                    <td className="p-3">{r.segment.roundsEnabled && r.registration ? `Round ${r.registration.round} (${r.registration.roundStatus})` : "-"}</td>
                    <td className="p-3">{r.prize}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {results.length === 0 && <p className="mt-6">{t(lang, "noResults")}</p>}
    </div>
  );
}
