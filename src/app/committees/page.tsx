import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Committees" };
export default async function CommitteesPage() {
  await requireFeature("committees");
  const lang = await getLang();
  const [committees, members] = await Promise.all([
    db.committee.findMany({ orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }] }),
    db.committeeMember.findMany({ where: { isPast: false }, orderBy: { sortOrder: "asc" } }),
  ]);
  const byCommittee = new Map<string, typeof members>();
  for (const m of members) byCommittee.set(m.committeeId, [...(byCommittee.get(m.committeeId) || []), m]);
  const roots = committees.filter((c) => !c.parentId || !committees.some((p) => p.id === c.parentId));
  const childrenOf = (id: string) => committees.filter((c) => c.parentId === id);
  function CommitteeBlock({ id, depth }: { id: string; depth: number }) {
    const committee = committees.find((c) => c.id === id);
    if (!committee) return null;
    const list = byCommittee.get(id) || [];
    return (
      <section className="mt-6" style={{ marginLeft: depth * 24 }}>
        <h2 className={depth === 0 ? "text-2xl font-bold" : "text-xl font-bold"}>
          {pick(lang, committee.nameEn, committee.nameBn)}
          {committee.termLabel && <span className="ml-2 text-sm font-normal" style={{ color: "var(--color-muted)" }}>{committee.termLabel}</span>}
        </h2>
        {committee.description && <p className="mt-1" style={{ color: "var(--color-muted)" }}>{committee.description}</p>}
        {list.length > 0 && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((m) => (
              <div key={m.id} className="card p-4">
                <p className="font-bold">{m.name}</p>
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>{m.designation}{m.termLabel ? ` · ${m.termLabel}` : ""}</p>
                {m.bio && <p className="mt-1 text-sm">{m.bio}</p>}
              </div>
            ))}
          </div>
        )}
        {childrenOf(id).map((child) => <CommitteeBlock key={child.id} id={child.id} depth={depth + 1} />)}
      </section>
    );
  }
  const unassigned = members.filter((m) => !m.committeeId);
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Committees</h1>
      {roots.map((c) => <CommitteeBlock key={c.id} id={c.id} depth={0} />)}
      {committees.length === 0 && unassigned.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {unassigned.map((m) => (
            <div key={m.id} className="card p-4"><p className="font-bold">{m.name}</p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>{m.designation}{m.termLabel ? ` · ${m.termLabel}` : ""}</p></div>
          ))}
        </div>
      )}
      {committees.length === 0 && members.length === 0 && <p className="mt-6">No committees listed yet.</p>}
    </div>
  );
}
