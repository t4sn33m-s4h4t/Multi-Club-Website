import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getResource } from "@/lib/resources";
import { jsonError, logActivity } from "@/lib/util";

export async function GET() {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const items = await db.trashItem.findMany({ orderBy: { createdAt: "desc" } });
  return Response.json({ items });
}

export async function POST(req: Request) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.trashId || !body?.action) return jsonError("Trash item and action required.");
  const item = await db.trashItem.findUnique({ where: { id: String(body.trashId) } });
  if (!item) return jsonError("Trash item not found.", 404);

  if (body.action === "purge") {
    await db.trashItem.delete({ where: { id: item.id } });
    await logActivity(session, "trash.purge", item.label);
    return Response.json({ ok: true });
  }
  if (body.action === "restore") {
    const resource = getResource(item.resource);
    if (!resource) return jsonError("Unknown resource for this item.");
    const data = JSON.parse(item.data) as Record<string, unknown>;
    for (const key of Object.keys(data)) {
      if (key.endsWith("At") && typeof data[key] === "string") data[key] = new Date(data[key] as string);
      if ((key === "startDate" || key === "endDate" || key === "deadline" || key === "expiresAt") && typeof data[key] === "string")
        data[key] = new Date(data[key] as string);
    }
    delete data.passwordHash;
    const delegate = (db as unknown as Record<string, { create: (a: unknown) => Promise<unknown> }>)[resource.model];
    try {
      await delegate.create({ data });
    } catch (e) {
      return jsonError(`Restore failed: ${e instanceof Error ? e.message : "unknown"}`);
    }
    await db.trashItem.delete({ where: { id: item.id } });
    await logActivity(session, "trash.restore", item.label);
    return Response.json({ ok: true });
  }
  return jsonError("Unknown action.");
}
