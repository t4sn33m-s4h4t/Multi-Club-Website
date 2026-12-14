import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { can } from "@/lib/capabilities";
import { jsonError, rateLimit } from "@/lib/util";

// POST {action:"thread",categoryId,title,body} | {action:"post",threadId,body}
//      {action:"pin"|"lock"|"deleteThread",threadId} | {action:"deletePost",postId}  (moderators)
export async function POST(req: Request) {
  const guard = await featureGuard("forums"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  if (action === "thread") {
    if (!rateLimit(`forum:${user.id}`, 10, 60_000)) return jsonError("Slow down a little.", 429);
    const category = await db.forumCategory.findUnique({ where: { id: String(body.categoryId || "") } });
    if (!category) return jsonError("Category not found.", 404);
    const title = String(body.title || "").trim().slice(0, 200);
    const text = String(body.body || "").trim().slice(0, 10000);
    if (!title || !text) return jsonError("Title and message are required.");
    const thread = await db.forumThread.create({ data: { categoryId: category.id, authorId: user.id, authorName: user.name, title } });
    await db.forumPost.create({ data: { threadId: thread.id, authorId: user.id, authorName: user.name, body: text } });
    return Response.json({ ok: true, thread }, { status: 201 });
  }
  if (action === "post") {
    if (!rateLimit(`forum:${user.id}`, 20, 60_000)) return jsonError("Slow down a little.", 429);
    const thread = await db.forumThread.findUnique({ where: { id: String(body.threadId || "") }, include: { category: true } });
    if (!thread) return jsonError("Thread not found.", 404);
    if (thread.locked && !(await can(user, "moderate_community"))) return jsonError("This thread is locked.", 403);
    const text = String(body.body || "").trim().slice(0, 10000);
    if (!text) return jsonError("Message is required.");
    const post = await db.forumPost.create({ data: { threadId: thread.id, authorId: user.id, authorName: user.name, body: text } });
    return Response.json({ ok: true, post }, { status: 201 });
  }
  if (["pin", "lock", "deleteThread", "deletePost"].includes(action)) {
    if (!(await can(user, "moderate_community"))) return jsonError("Moderator access required.", 403);
    if (action === "deletePost") {
      await db.forumPost.deleteMany({ where: { id: String(body.postId || "") } });
      return Response.json({ ok: true });
    }
    const thread = await db.forumThread.findUnique({ where: { id: String(body.threadId || "") } });
    if (!thread) return jsonError("Thread not found.", 404);
    if (action === "deleteThread") await db.forumThread.delete({ where: { id: thread.id } });
    else await db.forumThread.update({ where: { id: thread.id },
      data: action === "pin" ? { pinned: !thread.pinned } : { locked: !thread.locked } });
    return Response.json({ ok: true });
  }
  return jsonError("Unknown action.");
}
