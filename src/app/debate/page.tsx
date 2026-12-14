import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { parseJson } from "@/lib/util";
export const dynamic = "force-dynamic";
export const metadata = { title: "Debate" };
export default async function DebatePage() {
  await requireFeature("debate");
  const lang = await getLang();
  const tournaments = await db.debateTournament.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    include: { teams: true, rounds: { include: { ballots: true } } },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Debate Tournaments</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tournaments.map((tournament) => {
          const ballotCount = tournament.rounds.reduce((n, r) => n + r.ballots.length, 0);
          return (
            <Link key={tournament.id} href={`/debate/${tournament.id}`} className="card p-5">
              <h2 className="font-bold">{pick(lang, tournament.titleEn, tournament.titleBn)}</h2>
              <p className="mt-1 line-clamp-2 text-sm" style={{ color: "var(--color-muted)" }}>{tournament.description}</p>
              <p className="mt-3 text-sm font-medium">
                {tournament.teams.length} team(s) · {tournament.rounds.length} round(s) · {ballotCount} ballot(s)
              </p>
              {tournament.teams.length > 0 && (
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                  Teams: {tournament.teams.map((team) => team.name).slice(0, 4).join(", ")}
                  {tournament.teams.length > 4 ? "..." : ""}
                  {parseJson<string[]>(tournament.teams[0].members, []).length ? "" : ""}
                </p>
              )}
            </Link>
          );
        })}
        {tournaments.length === 0 && <p>No debate tournament published yet.</p>}
      </div>
    </div>
  );
}
