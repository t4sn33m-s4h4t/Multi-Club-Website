import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { parseJson } from "@/lib/util";
export const dynamic = "force-dynamic";
export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("profiles");
  const { id } = await params;
  const user = await db.user.findUnique({ where: { id } });
  if (!user || !user.publicProfile) notFound();
  const regs = await db.registration.findMany({ where: { userId: id }, select: { id: true } });
  const regIds = regs.map((r) => r.id);
  const [wins, certs] = await Promise.all([
    db.result.findMany({ where: { published: true, registrationId: { in: regIds } }, include: { segment: true }, orderBy: { position: "asc" } }),
    db.certificate.count({ where: { registrationId: { in: regIds } } }),
  ]);
  const score = user.points + wins.length * 10 + certs * 5;
  const skills = parseJson<string[]>(user.skills, []);
  const interests = parseJson<string[]>(user.interests, []);
  return (
    <div className="mx-auto max-w-3xl py-10">
      <div className="card p-6">
        <h1 className="text-3xl font-bold">{user.name}</h1>
        <p className="capitalize" style={{ color: "var(--color-muted)" }}>{user.role}{user.classCategory ? ` · ${user.classCategory}` : ""}{user.institution ? ` · ${user.institution}` : ""}</p>
        {user.bio && <p className="mt-3">{user.bio}</p>}
        {skills.length > 0 && <p className="mt-3"><b>Skills:</b> {skills.join(", ")}</p>}
        {interests.length > 0 && <p className="mt-1"><b>Interests:</b> {interests.join(", ")}</p>}
        {user.showEmail && <p className="mt-1">{user.email}</p>}
        {user.showPhone && user.phone && <p>{user.phone}</p>}
        <Link href={`/messages?to=${user.id}`} className="btn mt-4 px-4 py-2 text-sm">Send a message</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[["Score", score], ["Points", user.points], ["Wins", wins.length], ["Certificates", certs]].map(([label, v]) => (
          <div key={String(label)} className="card p-4 text-center"><p className="text-2xl font-bold">{v}</p><p className="text-sm" style={{ color: "var(--color-muted)" }}>{label}</p></div>
        ))}
      </div>
      <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>Registrations: {regs.length}. Score = points + wins x 10 + certificates x 5.</p>
      <h2 className="mt-8 text-2xl font-bold">Achievements</h2>
      {wins.length === 0 ? <p className="mt-2">No published wins yet.</p> : (
        <ul className="mt-3 space-y-2">{wins.map((r) => (
          <li key={r.id} className="card p-4"><b>#{r.position}</b> in {r.segment.titleEn}{r.prize ? ` · ${r.prize}` : ""}</li>))}</ul>
      )}
    </div>
  );
}
