import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Forum" };
export default async function ForumPage() {
  await requireFeature("forums");
  const [lang, user] = await Promise.all([getLang(), requireUser()]);
  const categories = await db.forumCategory.findMany({
    where: user ? {} : { visibility: "public" },
    orderBy: { sortOrder: "asc" }, include: { _count: { select: { threads: true } } } });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Forum</h1>
      {!user && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}><Link href="/login" className="underline">Log in</Link> to see member categories and join discussions.</p>}
      <div className="mt-6 space-y-3">
        {categories.map((c) => (
          <Link key={c.id} href={`/forum/${c.id}`} className="card block p-5 hover:opacity-90">
            <p className="font-bold">{pick(lang, c.nameEn, c.nameBn)}
              {c.visibility !== "public" && <span className="ml-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>Members</span>}</p>
            {c.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{c.description}</p>}
            <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>{c._count.threads} thread(s)</p>
          </Link>
        ))}
        {categories.length === 0 && <p>No forum categories yet.</p>}
      </div>
    </div>
  );
}
