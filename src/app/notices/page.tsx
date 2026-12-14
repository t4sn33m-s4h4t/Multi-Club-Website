import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Notices" };
export default async function NoticesPage() {
  const lang = await getLang();
  const notices = await db.notice.findMany({
    where: { published: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "notices")}</h1>
      <div className="mt-6 space-y-3">
        {notices.map((notice) => (
          <article key={notice.id} className="card p-5">
            <h2 className="font-bold">
              {notice.pinned && <span className="mr-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>Pinned</span>}
              {pick(lang, notice.titleEn, notice.titleBn)}
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>{notice.createdAt.toLocaleDateString()}</p>
            <div className="prose-club mt-2">
              {pick(lang, notice.bodyEn, notice.bodyBn).split("\n").map((line, i) => <p key={i}>{line}</p>)}
            </div>
          </article>
        ))}
        {notices.length === 0 && <p>{t(lang, "noResults")}</p>}
      </div>
    </div>
  );
}
