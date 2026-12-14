import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import AmbassadorForm from "./AmbassadorForm";
export const dynamic = "force-dynamic";
export default async function AmbassadorsPage() {
  await requireFeature("ambassadors");
  const session = await getSession();
  const [approved, grouped, mine] = await Promise.all([
    db.ambassador.findMany({ where: { status: "approved" }, orderBy: { name: "asc" } }),
    db.registration.groupBy({ by: ["ambassadorCode"], where: { ambassadorCode: { not: "" } }, _count: { _all: true } }),
    session ? db.ambassador.findFirst({ where: { OR: [{ email: session.email }, { email: session.email.toLowerCase() }, { userId: session.id }] }, orderBy: { createdAt: "desc" } }) : null,
  ]);
  const counts = new Map(grouped.map((g) => [g.ambassadorCode, g._count._all]));
  const leaderboard = approved
    .map((a) => ({ ...a, referrals: a.referralCode ? counts.get(a.referralCode) ?? 0 : 0 }))
    .sort((a, b) => b.referrals - a.referrals || a.name.localeCompare(b.name));
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Campus Ambassadors</h1>
      {mine && (
        <div className="card mt-6 max-w-xl p-5">
          <p className="font-bold">Your ambassador application</p>
          <p className="mt-1 text-sm">Status: {mine.status}</p>
          {mine.referralCode && (
            <p className="mt-1 text-sm">
              Your referral code: <strong>{mine.referralCode}</strong>
              {mine.status === "approved" ? " - share it so registrations count for you." : " - it becomes active after approval."}
            </p>
          )}
          {mine.referralCode && <p className="mt-1 text-sm">{counts.get(mine.referralCode) ?? 0} registration(s) with your code so far.</p>}
        </div>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {approved.map((a) => (
          <div key={a.id} className="card p-5">
            <p className="font-bold">{a.name}</p>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>{a.institution}</p>
          </div>
        ))}
        {approved.length === 0 && <p>Ambassador list coming soon.</p>}
      </div>
      {leaderboard.length > 0 && (
        <>
          <h2 className="mt-12 text-2xl font-bold">Referral leaderboard</h2>
          <div className="mt-4 space-y-2">
            {leaderboard.map((a, i) => (
              <div key={a.id} className="card flex flex-wrap justify-between gap-2 p-4">
                <p className="font-bold">#{i + 1} {a.name} <span className="text-sm font-normal" style={{ color: "var(--color-muted)" }}>{a.institution}</span></p>
                <p className="text-sm">{a.referrals} registration(s)</p>
              </div>
            ))}
          </div>
        </>
      )}
      <h2 className="mt-12 text-2xl font-bold">Apply to become an ambassador</h2>
      <AmbassadorForm />
    </div>
  );
}
