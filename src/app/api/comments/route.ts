import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { isFeatureOn } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { clientIp, jsonError, logActivity, rateLimit } from "@/lib/util";

/**
 * Public comments API.
 * GET ?targetType=blogPost|page&targetId= -> { enabled, comments }
 * POST { targetType, targetId, body, name?, email? } creates a
 * pending comment (auto-approved for moderators). Login is optional;
 * guests must give a name and email. 404 when the module is off.
 * Moderation: Admin > Comments.
 */
export async function GET(req: Request) {
  const settings = await getSettings();
  if (!isFeatureOn(settings, "comments"))
    return Response.json({ enabled: false, comments: [] });
  const url = new URL(req.url);
  const targetType = url.searchParams.get("targetType") || "";
  const targetId = url.searchParams.get("targetId") || "";
  if (!targetType || !targetId) return jsonError("targetType and targetId required.");
  const comments = await db.comment.findMany({
    where: { targetType, targetId, status: "approved" },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: { id: true, authorName: true, body: true, createdAt: true },
  });
  return Response.json({ enabled: true, comments });
}

export async function POST(req: Request) {
  const settings = await getSettings();
  if (!isFeatureOn(settings, "comments"))
    return jsonError("Comments are disabled.", 404);
  if (!rateLimit(`comment:${clientIp(req)}`, 10, 10 * 60 * 1000))
    return jsonError("Too many comments. Please wait a few minutes.", 429);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const targetType = String(body?.targetType || "");
  const targetId = String(body?.targetId || "");
  const text = String(body?.body || "").trim();
  if (!["blogPost", "page"].includes(targetType) || !targetId)
    return jsonError("Invalid comment target.");
  if (!text || text.length > 2000) return jsonError("Comment must be 1-2000 characters.");

  const target =
    targetType === "blogPost"
      ? await db.blogPost.findUnique({ where: { id: targetId }, select: { id: true } })
      : await db.page.findUnique({ where: { id: targetId }, select: { id: true } });
  if (!target) return jsonError("Comment target not found.", 404);

  const session = await getSession();
  const name = session?.name || String(body?.name || "").trim();
  const email = session?.email || String(body?.email || "").trim();
  if (!name) return jsonError("Your name is required.");
  if (!session && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return jsonError("A valid email is required (it is not shown).");

  const autoApprove = session ? await can(session, "moderate_community") : false;
  const comment = await db.comment.create({
    data: {
      targetType,
      targetId,
      authorId: session?.id || "",
      authorName: name.slice(0, 80),
      authorEmail: email.slice(0, 120),
      body: text,
      status: autoApprove ? "approved" : "pending",
    },
  });
  if (session) await logActivity(session, "comment.create", targetType);
  return Response.json({ ok: true, id: comment.id, status: comment.status });
}
