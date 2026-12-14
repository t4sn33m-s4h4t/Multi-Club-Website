import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { parseJson } from "@/lib/util";
import BallotForm from "./BallotForm";
export const dynamic = "force-dynamic";
export default async function DebateTournamentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("debate");
  const { id } = await params;
  const lang = await getLang();
  const session = await getSession();
  const tournament = await db.debateTournament.findUnique({
    where: { id },
    include: {
      teams: true,
      rounds: { orderBy: { sortOrder: "asc" }, include: { ballots: { orderBy: { createdAt: "asc" } } } },
    },
  });
  if (!tournament || !tournament.published) notFound();
  const teamName = new Map(tournament.teams.map((t) => [t.id, t.name]));
  // Tab standings computed from ballots (wins, then points / speaker points).
  const tab = tournament.teams.map((team) => {
    let wins = 0, points = 0, debates = 0;
    for (const round of tournament.rounds) for (const ballot of round.ballots) {
      if (ballot.govTeamId !== team.id && ballot.oppTeamId !== team.id) continue;
      debates += 1;
      if (ballot.winnerTeamId === team.id) wins += 1;
      points += ballot.govTeamId === team.id ? ballot.govPoints : ballot.oppPoints;
    }
    return { team, wins, points, speakerPoints: points, debates };
  }).sort((a, b) => b.wins - a.wins || b.points - a.points || a.team.name.localeCompare(b.team.name));
  const canBallot = session && ["admin", "moderator", "judge"].includes(session.role);

  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{pick(lang, tournament.titleEn, tournament.titleBn)}</h1>
      {tournament.description && <p className="mt-2 max-w-3xl">{tournament.description}</p>}

      <h2 className="mt-10 text-2xl font-bold">Tab standings</h2>
      <div className="card mt-3 overflow-x-auto">
        <table className="w-full text-left">
          <thead><tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
            <th className="p-3">#</th><th className="p-3">Team</th><th className="p-3">Institution</th>
            <th className="p-3">Debates</th><th className="p-3">Wins</th><th className="p-3">Points</th><th className="p-3">Speaker points</th>
          </tr></thead>
          <tbody>
            {tab.map((row, i) => (
              <tr key={row.team.id} className="border-b last:border-0" style={{ borderColor: "var(--color-line)" }}>
                <td className="p-3 font-bold">{i + 1}</td>
                <td className="p-3 font-semibold">{row.team.name}
                  {parseJson<string[]>(row.team.members, []).length > 0 &&
                    <span className="block text-sm font-normal" style={{ color: "var(--color-muted)" }}>
                      {parseJson<string[]>(row.team.members, []).join(", ")}
                    </span>}
                </td>
                <td className="p-3">{row.team.institution}</td>
                <td className="p-3">{row.debates}</td><td className="p-3">{row.wins}</td>
                <td className="p-3">{row.points}</td><td className="p-3">{row.speakerPoints}</td>
              </tr>
            ))}
            {tab.length === 0 && <tr><td className="p-3" colSpan={7}>No teams yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-2xl font-bold">Rounds and ballots</h2>
      <div className="mt-4 space-y-4">
        {tournament.rounds.map((round) => (
          <section key={round.id} className="card p-5">
            <h3 className="font-bold">{round.name}</h3>
            {round.motion && <p className="mt-1">Motion: {round.motion}</p>}
            <ul className="mt-3 space-y-2 text-sm">
              {round.ballots.map((ballot) => (
                <li key={ballot.id}>
                  <b>{teamName.get(ballot.govTeamId) ?? "Government"}</b> ({ballot.govPoints}) vs{" "}
                  <b>{teamName.get(ballot.oppTeamId) ?? "Opposition"}</b> ({ballot.oppPoints})
                  {ballot.winnerTeamId ? ` · Winner: ${teamName.get(ballot.winnerTeamId) ?? ""}` : ""}
                  {ballot.judgeName ? ` · Judge: ${ballot.judgeName}` : ""}
                  {ballot.note ? ` · ${ballot.note}` : ""}
                </li>
              ))}
              {round.ballots.length === 0 && <li>No ballots yet.</li>}
            </ul>
          </section>
        ))}
        {tournament.rounds.length === 0 && <p>No rounds yet.</p>}
      </div>
      {canBallot && (
        <BallotForm
          rounds={tournament.rounds.map((r) => ({ id: r.id, name: r.name }))}
          teams={tournament.teams.map((t) => ({ id: t.id, name: t.name }))}
        />
      )}
    </div>
  );
}
