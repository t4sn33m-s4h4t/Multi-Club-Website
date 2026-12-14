import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { isFeatureOn } from "@/lib/features";
import { getSession } from "@/lib/auth";
import CommentForm from "./CommentForm";

/**
 * Server component: approved comments plus a submission form.
 * Renders nothing when the comments module is off.
 * Usage: <Comments targetType="blogPost" targetId={post.id} />
 * Moderation happens at Admin > Comments.
 */
export default async function Comments({
  targetType,
  targetId,
}: {
  targetType: "blogPost" | "page" | string;
  targetId: string;
}) {
  const settings = await getSettings();
  if (!isFeatureOn(settings, "comments")) return null;

  const [comments, session] = await Promise.all([
    db.comment.findMany({
      where: { targetType, targetId, status: "approved" },
      orderBy: { createdAt: "asc" },
      take: 200,
    }),
    getSession(),
  ]);

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold">
        Comments{comments.length > 0 ? ` (${comments.length})` : ""}
      </h2>
      {comments.length === 0 ? (
        <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
          No comments yet. Be the first to share your thoughts.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {comments.map((comment) => (
            <li key={comment.id} className="card p-4">
              <p className="text-sm font-bold">
                {comment.authorName || "Guest"}{" "}
                <span className="font-normal" style={{ color: "var(--color-muted)" }}>
                  · {comment.createdAt.toLocaleDateString()}
                </span>
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{comment.body}</p>
            </li>
          ))}
        </ul>
      )}
      <CommentForm targetType={targetType} targetId={targetId} loggedInName={session?.name} />
    </section>
  );
}
