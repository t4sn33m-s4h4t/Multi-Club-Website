import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
export const dynamic = "force-dynamic";
export const metadata = { title: "Leaderboard" };
export default async function LeaderboardPage() {
  await requireFeature("profiles");
  const [users, regs, results, certs] = await Promise.all([
    db.user.findMany({ where: { publicProfile: true } }),
    db.registration.findMany({ select: { id: true, userId: true } }),
    db.result.findMany({ where: { published: true }, select: { registrationId: true } }),
    db.certificate.findMany({ select: { registrationId: true } }),
  ]);
  const owner = new Map(regs.map((r) => [r.id, r.userId]));
  const wins = new Map<string, number>(), certCount = new Map<string, number>();
  for (const r of results) { const o = r.registrationId && owner.get(r.registrationId); if (o) wins.set(o, (wins.get(o) || 0) + 1); }
  for (const c of certs) { const o = owner.get(c.registrationId); if (o) certCount.set(o, (certCount.get(o) || 0) + 1); }
  const rows = users.map((u) => ({ id: u.id, name: u.name, role: u.role, points: u.points,
    wins: wins.get(u.id) || 0, certs: certCount.get(u.id) || 0,
    score: u.points + (wins.get(u.id) || 0) * 10 + (certCount.get(u.id) || 0) * 5 }))
    .sort((a, b) => b.score - a.score || b.wins - a.wins || a.name.localeCompare(b.name)).slice(0, 100);
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Leaderboard</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>Score = points + wins x 10 + certificates x 5.</p>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
            <th className="p-3">#</th><th className="p-3">Member</th><th className="p-3">Points</th><th className="p-3">Wins</th><th className="p-3">Certificates</th><th className="p-3">Score</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={r.id} className="border-b" style={{ borderColor: "var(--color-line)" }}>
              <td className="p-3 font-bold">{i + 1}</td>
              <td className="p-3"><Link href={`/members/${r.id}`} className="font-semibold hover:underline">{r.name}</Link> <span className="capitalize" style={{ color: "var(--color-muted)" }}>({r.role})</span></td>
              <td className="p-3">{r.points}</td><td className="p-3">{r.wins}</td><td className="p-3">{r.certs}</td><td className="p-3 font-bold">{r.score}</td>
            </tr>))}</tbody>
        </table>
        {rows.length === 0 && <p className="p-4">No public profiles yet.</p>}
      </div>
    </div>
  );
}
