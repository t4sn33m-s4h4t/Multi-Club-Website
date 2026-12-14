import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { parseJson } from "@/lib/util";
export const dynamic = "force-dynamic";
export const metadata = { title: "Member Directory" };
export default async function DirectoryPage({ searchParams }: { searchParams: Promise<{ q?: string; skill?: string }> }) {
  await requireFeature("directory");
  const { q = "", skill = "" } = await searchParams;
  const users = await db.user.findMany({ where: { showInDirectory: true }, orderBy: { name: "asc" } });
  const allSkills = [...new Set(users.flatMap((u) => parseJson<string[]>(u.skills, [])))].sort();
  const rows = users.filter((u) => {
    const skills = parseJson<string[]>(u.skills, []);
    const hay = [u.name, u.bio, u.classCategory, u.institution || "", skills.join(" ")].join(" ").toLowerCase();
    return (!q || hay.includes(q.toLowerCase())) && (!skill || skills.some((s) => s.toLowerCase() === skill.toLowerCase()));
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Member Directory</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>Members who chose to be listed. Contact details appear only where the member allowed it.</p>
      <form className="mt-6 flex flex-wrap gap-2" action="/directory">
        <input className="input max-w-xs" name="q" defaultValue={q} placeholder="Search name, bio, class..." />
        <select className="input max-w-[220px]" name="skill" defaultValue={skill}>
          <option value="">All skills</option>
          {allSkills.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn px-4 py-2 text-sm">Search</button>
        {(q || skill) && <Link href="/directory" className="btn-outline px-4 py-2 text-sm">Clear</Link>}
      </form>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((u) => {
          const skills = parseJson<string[]>(u.skills, []);
          return (
            <div key={u.id} className="card p-5">
              <p className="font-bold">{u.publicProfile ? <Link href={`/members/${u.id}`} className="hover:underline">{u.name}</Link> : u.name}</p>
              <p className="text-sm capitalize" style={{ color: "var(--color-muted)" }}>{u.role}{u.classCategory ? ` · ${u.classCategory}` : ""}{u.institution ? ` · ${u.institution}` : ""}</p>
              {u.bio && <p className="mt-2 text-sm">{u.bio}</p>}
              {skills.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{skills.map((s) => (
                <Link key={s} href={`/directory?skill=${encodeURIComponent(s)}`} className="rounded-full border px-2 py-0.5 text-xs" style={{ borderColor: "var(--color-line)" }}>{s}</Link>))}</p>}
              {u.showEmail && <p className="mt-2 text-sm">{u.email}</p>}
              {u.showPhone && u.phone && <p className="text-sm">{u.phone}</p>}
              <Link href={`/messages?to=${u.id}`} className="btn-outline mt-3 px-3 py-1.5 text-sm">Message</Link>
            </div>
          );
        })}
      </div>
      {rows.length === 0 && <p className="mt-6">No members match.</p>}
    </div>
  );
}
