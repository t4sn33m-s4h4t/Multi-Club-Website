import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { can } from "@/lib/capabilities";
import { DeletePostButton, ModerationBar, ReplyForm } from "../../ForumClient";
export const dynamic = "force-dynamic";
export default async function ForumThreadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("forums");
  const { id } = await params;
  const [user, thread] = await Promise.all([requireUser(),
    db.forumThread.findUnique({ where: { id }, include: { category: true, posts: { orderBy: { createdAt: "asc" } } } })]);
  if (!thread) notFound();
  if (thread.category.visibility !== "public" && !user) redirect("/login");
  const moderator = await can(user, "moderate_community");
  return (
    <div className="mx-auto max-w-3xl py-10">
      <Link href={`/forum/${thread.categoryId}`} className="btn-outline px-3 py-1.5 text-sm">Back to {thread.category.nameEn}</Link>
      <h1 className="mt-4 text-3xl font-bold">{thread.pinned && "📌 "}{thread.locked && "🔒 "}{thread.title}</h1>
      {moderator && <ModerationBar threadId={thread.id} pinned={thread.pinned} locked={thread.locked} categoryId={thread.categoryId} />}
      <div className="mt-6 space-y-3">
        {thread.posts.map((p) => (
          <article key={p.id} className="card p-4">
            <p className="text-sm font-bold">{p.authorName} <span className="font-normal" style={{ color: "var(--color-muted)" }}>· {p.createdAt.toLocaleString()}</span>
              {moderator && <> · <DeletePostButton postId={p.id} /></>}</p>
            <p className="mt-2 whitespace-pre-wrap">{p.body}</p>
          </article>
        ))}
      </div>
      {thread.locked && !moderator ? <p className="mt-6 font-medium">This thread is locked.</p>
        : user ? <ReplyForm threadId={thread.id} />
        : <p className="mt-6"><Link href="/login" className="underline">Log in</Link> to reply.</p>}
    </div>
  );
}
