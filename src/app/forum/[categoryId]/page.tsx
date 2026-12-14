import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { NewThreadForm } from "../ForumClient";
export const dynamic = "force-dynamic";
export default async function ForumCategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
  await requireFeature("forums");
  const { categoryId } = await params;
  const [lang, user, category] = await Promise.all([getLang(), requireUser(),
    db.forumCategory.findUnique({ where: { id: categoryId } })]);
  if (!category) notFound();
  if (category.visibility !== "public" && !user) redirect("/login");
  const threads = await db.forumThread.findMany({ where: { categoryId },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], include: { _count: { select: { posts: true } } } });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <Link href="/forum" className="btn-outline px-3 py-1.5 text-sm">All categories</Link>
      <h1 className="mt-4 text-3xl font-bold">{pick(lang, category.nameEn, category.nameBn)}</h1>
      {category.description && <p className="mt-1" style={{ color: "var(--color-muted)" }}>{category.description}</p>}
      <div className="mt-6 space-y-3">
        {threads.map((t) => (
          <Link key={t.id} href={`/forum/thread/${t.id}`} className="card block p-4 hover:opacity-90">
            <p className="font-bold">{t.pinned && "📌 "}{t.locked && "🔒 "}{t.title}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>by {t.authorName} · {t._count.posts} post(s) · {t.createdAt.toLocaleDateString()}</p>
          </Link>
        ))}
        {threads.length === 0 && <p>No threads yet.</p>}
      </div>
      {user ? <NewThreadForm categoryId={category.id} />
        : <p className="mt-6"><Link href="/login" className="underline">Log in</Link> to start a thread.</p>}
    </div>
  );
}
