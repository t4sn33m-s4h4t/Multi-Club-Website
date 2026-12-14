import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getResource } from "@/lib/resources";
import { jsonError, logActivity, slugify } from "@/lib/util";
import { cleanData } from "@/lib/clean-data";
import { featureGuard } from "@/lib/features";

type Delegate = {
  findMany: (args?: unknown) => Promise<Record<string, unknown>[]>;
  create: (args: unknown) => Promise<Record<string, unknown>>;
};

function delegate(model: string): Delegate {
  return (db as unknown as Record<string, Delegate>)[model];
}


export async function GET(_req: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource: slug } = await params;
  const resource = getResource(slug);
  if (!resource) return jsonError("Unknown resource.", 404);
  const session = await requireUser(resource.adminOnly ? ["admin"] : ["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  if (resource.feature) {
    const guard = await featureGuard(resource.feature);
    if (guard) return guard;
  }
  const items = await delegate(resource.model).findMany({ orderBy: { id: "desc" } });
  const safe = items.map((item) => {
    const copy = { ...item };
    delete copy.passwordHash;
    delete copy.verifyToken;
    delete copy.resetToken;
    return copy;
  });
  return Response.json({ items: safe });
}

export async function POST(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource: slug } = await params;
  const resource = getResource(slug);
  if (!resource) return jsonError("Unknown resource.", 404);
  const session = await requireUser(resource.adminOnly ? ["admin"] : ["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  if (resource.feature) {
    const guard = await featureGuard(resource.feature);
    if (guard) return guard;
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");
  const data = cleanData(resource, body);
  if ("slug" in data && !data.slug)
    data.slug = slugify(String(data.titleEn ?? data.nameEn ?? "item"));
  try {
    const created = await delegate(resource.model).create({ data });
    await logActivity(session, `${slug}.create`, String(created[resource.titleField] ?? created.id));
    const copy = { ...created };
    delete copy.passwordHash;
    return Response.json({ ok: true, item: copy });
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Create failed.");
  }
}
