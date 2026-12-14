import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { t } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Committee" };
export default async function CommitteePage() {
  const lang = await getLang();
  const members = await db.committeeMember.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "committee")}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {members.map((member) => (
          <div key={member.id} className="card p-5 text-center">
            {member.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={member.photoUrl} alt={member.name} className="mx-auto h-24 w-24 rounded-full object-cover" />
            ) : (
              <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold text-white" style={{ background: "var(--color-primary)" }}>
                {member.name.charAt(0)}
              </span>
            )}
            <p className="mt-3 font-bold">{member.name}</p>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>{member.designation}</p>
          </div>
        ))}
        {members.length === 0 && <p>{t(lang, "noResults")}</p>}
      </div>
    </div>
  );
}
