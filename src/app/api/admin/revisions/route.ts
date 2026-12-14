import { db } from "@/lib/db";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError } from "@/lib/util";

/**
 * GET /api/admin/revisions?entityType=page|blogPost|magazineArticle&entityId=
 * Lists revision snapshots, newest first. Capability: manage_content.
 */
export async function GET(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const url = new URL(req.url);
  const entityType = url.searchParams.get("entityType") || "";
  const entityId = url.searchParams.get("entityId") || "";
  if (!entityType || !entityId) return jsonError("entityType and entityId required.");
  const revisions = await db.revision.findMany({
    where: { entityType, entityId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return Response.json({ revisions });
}
