import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getResource } from "@/lib/resources";
import { jsonError, logActivity } from "@/lib/util";
import { cleanData } from "@/lib/clean-data";

type Delegate = {
  findUnique: (args: unknown) => Promise<Record<string, unknown> | null>;
  update: (args: unknown) => Promise<Record<string, unknown>>;
  delete: (args: unknown) => Promise<Record<string, unknown>>;
};

function delegate(model: string): Delegate {
  return (db as unknown as Record<string, Delegate>)[model];
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource: slug, id } = await params;
  const resource = getResource(slug);
  if (!resource) return jsonError("Unknown resource.", 404);
  const session = await requireUser(resource.adminOnly ? ["admin"] : ["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");
  const data = cleanData(resource, body);
  try {
    const updated = await delegate(resource.model).update({ where: { id }, data });
    await logActivity(session, `${slug}.update`, String(updated[resource.titleField] ?? id));
    const copy = { ...updated };
    delete copy.passwordHash;
    return Response.json({ ok: true, item: copy });
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Update failed.");
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource: slug, id } = await params;
  const resource = getResource(slug);
  if (!resource) return jsonError("Unknown resource.", 404);
  const session = await requireUser(resource.adminOnly ? ["admin"] : ["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const existing = await delegate(resource.model).findUnique({ where: { id } });
  if (!existing) return jsonError("Not found.", 404);
  // Snapshot to trash first so it can be restored.
  const snapshot = { ...existing };
  delete snapshot.passwordHash;
  await db.trashItem.create({
    data: {
      resource: slug,
      originalId: id,
      label: String(existing[resource.titleField] ?? id),
      data: JSON.stringify(snapshot),
      deletedBy: session.name,
    },
  });
  await delegate(resource.model).delete({ where: { id } });
  await logActivity(session, `${slug}.delete`, String(existing[resource.titleField] ?? id));
  return Response.json({ ok: true, message: "Moved to trash." });
}
