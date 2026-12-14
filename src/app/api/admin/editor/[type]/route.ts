import { db } from "@/lib/db";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity, slugify } from "@/lib/util";
import { parseBlocks, serializeBlocks } from "@/lib/blocks";

/**
 * Block editor API for page | blogPost | magazineArticle.
 * Capability: manage_content.
 *
 * GET  /api/admin/editor/[type]?id=   -> { item, revisions }
 * POST /api/admin/editor/[type]       -> create { title, slug?, body,
 *      blocks, visibility, status, publishAt, issueId? (magazine) }
 * PATCH /api/admin/editor/[type]      -> update { id, ...same fields }
 *      With { autosave: true } only a draft Revision is stored and
 *      the live item is left untouched.
 * Every non-autosave save also stores a Revision snapshot.
 */

type EntityType = "page" | "blogPost" | "magazineArticle";
const TYPES: EntityType[] = ["page", "blogPost", "magazineArticle"];

function parseType(raw: string): EntityType | null {
  return TYPES.includes(raw as EntityType) ? (raw as EntityType) : null;
}

async function findItem(type: EntityType, id: string) {
  if (type === "page") return db.page.findUnique({ where: { id } });
  if (type === "blogPost") return db.blogPost.findUnique({ where: { id } });
  return db.magazineArticle.findUnique({ where: { id } });
}

function toEditorItem(type: EntityType, row: Record<string, unknown>) {
  return {
    id: row.id,
    type,
    title: row.titleEn ?? "",
    titleBn: row.titleBn ?? "",
    slug: row.slug ?? "",
    body: row.bodyEn ?? "",
    bodyBn: row.bodyBn ?? "",
    blocks: row.blocks ?? "[]",
    visibility: row.visibility ?? "public",
    status: row.status ?? "published",
    publishAt: row.publishAt ?? null,
    coverUrl: row.coverUrl ?? "",
    issueId: row.issueId ?? "",
    authorName: row.authorName ?? "",
    updatedAt: row.updatedAt ?? null,
  };
}

async function uniqueSlug(type: "page" | "blogPost", wanted: string, excludeId?: string) {
  const base = slugify(wanted) || "untitled";
  let slug = base;
  for (let n = 2; n < 100; n++) {
    const clash =
      type === "page"
        ? await db.page.findUnique({ where: { slug }, select: { id: true } })
        : await db.blogPost.findUnique({ where: { slug }, select: { id: true } });
    if (!clash || clash.id === excludeId) return slug;
    slug = `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
}

async function storeRevision(
  type: EntityType,
  entityId: string,
  title: string,
  body: string,
  blocks: string,
  authorName: string
) {
  const last = await db.revision.findFirst({
    where: { entityType: type, entityId },
    orderBy: { createdAt: "desc" },
  });
  if (last && last.title === title && last.body === body && last.blocks === blocks) return last;
  return db.revision.create({
    data: { entityType: type, entityId, title, body, blocks, authorName },
  });
}

interface EditorInput {
  title: string;
  titleBn: string;
  slug: string;
  body: string;
  bodyBn: string;
  blocks: string;
  visibility: string;
  status: string;
  publishAt: Date | null;
  coverUrl: string;
  issueId: string;
  authorName: string;
}

function readInput(body: Record<string, unknown>): EditorInput {
  const status = ["draft", "published", "scheduled"].includes(String(body.status))
    ? String(body.status)
    : "draft";
  const publishRaw = body.publishAt ? new Date(String(body.publishAt)) : null;
  return {
    title: String(body.title ?? body.titleEn ?? "").trim(),
    titleBn: String(body.titleBn ?? ""),
    slug: String(body.slug ?? "").trim(),
    body: String(body.body ?? body.bodyEn ?? ""),
    bodyBn: String(body.bodyBn ?? ""),
    blocks: serializeBlocks(parseBlocks((body.blocks as string) ?? "[]")),
    visibility: ["public", "members", "admin"].includes(String(body.visibility))
      ? String(body.visibility)
      : "public",
    status,
    publishAt: publishRaw && !Number.isNaN(publishRaw.getTime()) ? publishRaw : null,
    coverUrl: String(body.coverUrl ?? ""),
    issueId: String(body.issueId ?? ""),
    authorName: String(body.authorName ?? ""),
  };
}

export async function GET(req: Request, ctx: { params: Promise<{ type: string }> }) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const type = parseType((await ctx.params).type);
  if (!type) return jsonError("Unknown editor type.", 404);
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id || id === "new") return Response.json({ item: null, revisions: [] });
  const row = await findItem(type, id);
  if (!row) return jsonError("Item not found.", 404);
  const revisions = await db.revision.findMany({
    where: { entityType: type, entityId: id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return Response.json({ item: toEditorItem(type, row as unknown as Record<string, unknown>), revisions });
}

export async function POST(req: Request, ctx: { params: Promise<{ type: string }> }) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const type = parseType((await ctx.params).type);
  if (!type) return jsonError("Unknown editor type.", 404);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");
  const input = readInput(body);
  if (!input.title) return jsonError("Title is required.");

  let row: Record<string, unknown>;
  if (type === "magazineArticle") {
    if (!input.issueId) return jsonError("Choose a magazine issue first (issueId).");
    const issue = await db.magazineIssue.findUnique({ where: { id: input.issueId } });
    if (!issue) return jsonError("Magazine issue not found.", 404);
    row = (await db.magazineArticle.create({
      data: {
        issueId: input.issueId,
        titleEn: input.title,
        titleBn: input.titleBn,
        authorName: input.authorName || session.name,
        bodyEn: input.body,
        bodyBn: input.bodyBn,
        blocks: input.blocks,
      },
    })) as unknown as Record<string, unknown>;
  } else {
    const slug = await uniqueSlug(type, input.slug || input.title);
    const data = {
      slug,
      titleEn: input.title,
      titleBn: input.titleBn,
      bodyEn: input.body,
      bodyBn: input.bodyBn,
      blocks: input.blocks,
      visibility: input.visibility,
      status: input.status,
      publishAt: input.status === "scheduled" ? input.publishAt : null,
      published: input.status === "published",
      authorId: session.id,
      ...(type === "blogPost" ? { coverUrl: input.coverUrl } : {}),
    };
    row = (type === "page"
      ? await db.page.create({ data })
      : await db.blogPost.create({ data })) as unknown as Record<string, unknown>;
  }

  await storeRevision(type, String(row.id), input.title, input.body, input.blocks, session.name);
  await logActivity(session, `editor.create.${type}`, input.title);
  return Response.json({ ok: true, item: toEditorItem(type, row) });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ type: string }> }) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const type = parseType((await ctx.params).type);
  if (!type) return jsonError("Unknown editor type.", 404);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");
  const id = String(body.id || "");
  if (!id) return jsonError("Item id required.");
  const existing = await findItem(type, id);
  if (!existing) return jsonError("Item not found.", 404);
  const input = readInput(body);
  if (!input.title) return jsonError("Title is required.");

  if (body.autosave) {
    const revision = await storeRevision(
      type, id, input.title, input.body, input.blocks, `${session.name} (autosave)`
    );
    return Response.json({ ok: true, autosaved: true, revisionId: revision.id });
  }

  let row: Record<string, unknown>;
  if (type === "magazineArticle") {
    row = (await db.magazineArticle.update({
      where: { id },
      data: {
        titleEn: input.title,
        titleBn: input.titleBn,
        authorName: input.authorName,
        bodyEn: input.body,
        bodyBn: input.bodyBn,
        blocks: input.blocks,
        ...(input.issueId ? { issueId: input.issueId } : {}),
      },
    })) as unknown as Record<string, unknown>;
  } else {
    const slug = await uniqueSlug(type, input.slug || input.title, id);
    const data = {
      slug,
      titleEn: input.title,
      titleBn: input.titleBn,
      bodyEn: input.body,
      bodyBn: input.bodyBn,
      blocks: input.blocks,
      visibility: input.visibility,
      status: input.status,
      publishAt: input.status === "scheduled" ? input.publishAt : null,
      published: input.status === "published",
      ...(type === "blogPost" ? { coverUrl: input.coverUrl } : {}),
    };
    row = (type === "page"
      ? await db.page.update({ where: { id }, data })
      : await db.blogPost.update({ where: { id }, data })) as unknown as Record<string, unknown>;
  }

  await storeRevision(type, id, input.title, input.body, input.blocks, session.name);
  await logActivity(session, `editor.update.${type}`, input.title);
  return Response.json({ ok: true, item: toEditorItem(type, row) });
}
