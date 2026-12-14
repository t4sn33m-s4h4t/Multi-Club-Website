import { db } from "@/lib/db";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity } from "@/lib/util";

/**
 * POST /api/admin/revisions/restore { id }
 * Restores title/body/blocks from a revision onto its page, blog
 * post or magazine article. The current state is snapshotted first,
 * so a restore can itself be undone. Capability: manage_content.
 */
export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id || "");
  if (!id) return jsonError("Revision id required.");
  const revision = await db.revision.findUnique({ where: { id } });
  if (!revision) return jsonError("Revision not found.", 404);

  const { entityType, entityId } = revision;
  const current =
    entityType === "page"
      ? await db.page.findUnique({ where: { id: entityId } })
      : entityType === "blogPost"
        ? await db.blogPost.findUnique({ where: { id: entityId } })
        : entityType === "magazineArticle"
          ? await db.magazineArticle.findUnique({ where: { id: entityId } })
          : null;
  if (!current) return jsonError("The original item no longer exists.", 404);

  await db.revision.create({
    data: {
      entityType,
      entityId,
      title: current.titleEn,
      body: current.bodyEn,
      blocks: current.blocks,
      authorName: `${session.name} (before restore)`,
    },
  });

  const data = { titleEn: revision.title, bodyEn: revision.body, blocks: revision.blocks };
  if (entityType === "page") await db.page.update({ where: { id: entityId }, data });
  else if (entityType === "blogPost") await db.blogPost.update({ where: { id: entityId }, data });
  else await db.magazineArticle.update({ where: { id: entityId }, data });

  await logActivity(session, "revision.restore", `${entityType} ${revision.title}`);
  return Response.json({ ok: true, entityType, entityId });
}
