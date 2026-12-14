import { db } from "@/lib/db";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity, slugify } from "@/lib/util";

/**
 * POST /api/admin/import-export/import
 * Body: the JSON produced by the export endpoint (or its `content`
 * object). Everything is created with new ids; relations (post
 * category, segment event, gallery album, magazine issue, poll
 * options) are remapped, and slugs are de-duplicated. Existing
 * content is never overwritten or deleted. Settings in the file are
 * ignored so secrets and identity stay with this site.
 * Capability: manage_settings. Returns { ok, created: {collection: n} }.
 */

type Row = Record<string, unknown>;

function rows(content: Record<string, unknown>, key: string): Row[] {
  const value = content[key];
  return Array.isArray(value) ? (value as Row[]) : [];
}

/** Copy a row without identity/timestamp fields; revive date fields. */
function clean(row: Row, dateFields: string[], drop: string[] = []): Row {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === "id" || key === "createdAt" || key === "updatedAt" || drop.includes(key)) continue;
    if (dateFields.includes(key)) {
      out[key] = value ? new Date(String(value)) : null;
    } else {
      out[key] = value;
    }
  }
  return out;
}

async function uniqueSlug(
  find: (slug: string) => Promise<{ id: string } | null>,
  wanted: string
): Promise<string> {
  const base = slugify(wanted) || "item";
  let slug = base;
  for (let n = 2; n < 200; n++) {
    if (!(await find(slug))) return slug;
    slug = `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
}

export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Send the exported JSON as the request body.");
  const content = (body.content && typeof body.content === "object"
    ? body.content
    : body) as Record<string, unknown>;

  const created: Record<string, number> = {};
  const bump = (key: string) => {
    created[key] = (created[key] || 0) + 1;
  };

  // Categories first so posts can point at them.
  const categoryMap = new Map<string, string>();
  for (const row of rows(content, "blogCategories")) {
    const slug = await uniqueSlug(
      (s) => db.blogCategory.findUnique({ where: { slug: s }, select: { id: true } }),
      String(row.slug || row.nameEn || "category")
    );
    const made = await db.blogCategory.create({
      data: { nameEn: String(row.nameEn || "Category"), nameBn: String(row.nameBn || ""), slug },
    });
    if (row.id) categoryMap.set(String(row.id), made.id);
    bump("blogCategories");
  }

  for (const row of rows(content, "pages")) {
    const slug = await uniqueSlug(
      (s) => db.page.findUnique({ where: { slug: s }, select: { id: true } }),
      String(row.slug || row.titleEn || "page")
    );
    await db.page.create({
      data: { ...clean(row, ["publishAt"], ["slug", "authorId"]), slug, authorId: "" } as never,
    });
    bump("pages");
  }

  for (const row of rows(content, "blogPosts")) {
    const slug = await uniqueSlug(
      (s) => db.blogPost.findUnique({ where: { slug: s }, select: { id: true } }),
      String(row.slug || row.titleEn || "post")
    );
    await db.blogPost.create({
      data: {
        ...clean(row, ["publishAt"], ["slug", "authorId", "categoryId"]),
        slug,
        authorId: "",
        categoryId: row.categoryId ? categoryMap.get(String(row.categoryId)) || null : null,
      } as never,
    });
    bump("blogPosts");
  }

  for (const row of rows(content, "notices")) {
    await db.notice.create({ data: clean(row, ["expiresAt"]) as never });
    bump("notices");
  }

  const eventMap = new Map<string, string>();
  for (const row of rows(content, "events")) {
    const made = await db.event.create({
      data: clean(row, ["startDate", "endDate", "recurrenceUntil"], ["parentEventId"]) as never,
    });
    if (row.id) eventMap.set(String(row.id), made.id);
    bump("events");
  }
  for (const row of rows(content, "segments")) {
    const eventId = row.eventId ? eventMap.get(String(row.eventId)) : undefined;
    if (!eventId) continue;
    await db.segment.create({
      data: { ...clean(row, ["deadline", "submissionDeadline"], ["eventId", "accessCode"]), eventId, accessCode: "" } as never,
    });
    bump("segments");
  }

  const albumMap = new Map<string, string>();
  for (const row of rows(content, "galleryAlbums")) {
    const made = await db.galleryAlbum.create({ data: clean(row, []) as never });
    if (row.id) albumMap.set(String(row.id), made.id);
    bump("galleryAlbums");
  }
  for (const row of rows(content, "galleryImages")) {
    const albumId = row.albumId ? albumMap.get(String(row.albumId)) : undefined;
    if (!albumId) continue;
    await db.galleryImage.create({ data: { ...clean(row, [], ["albumId"]), albumId } as never });
    bump("galleryImages");
  }

  const simple: [string, (data: never) => Promise<unknown>, string[]][] = [
    ["faq", (d) => db.faq.create({ data: d }), []],
    ["sponsors", (d) => db.sponsor.create({ data: d }), []],
    ["committeeMembers", (d) => db.committeeMember.create({ data: d }), []],
    ["committees", (d) => db.committee.create({ data: d }), []],
    ["menuItems", (d) => db.menuItem.create({ data: d }), []],
    ["widgets", (d) => db.widget.create({ data: d }), []],
    ["achievements", (d) => db.achievement.create({ data: d }), []],
    ["documents", (d) => db.documentResource.create({ data: d }), []],
    ["opportunities", (d) => db.opportunity.create({ data: d }), ["deadline"]],
  ];
  for (const [key, create, dates] of simple) {
    for (const row of rows(content, key)) {
      await create(clean(row, dates) as never);
      bump(key);
    }
  }

  const issueMap = new Map<string, string>();
  for (const row of rows(content, "magazineIssues")) {
    const made = await db.magazineIssue.create({ data: clean(row, ["publishedAt"]) as never });
    if (row.id) issueMap.set(String(row.id), made.id);
    bump("magazineIssues");
  }
  for (const row of rows(content, "magazineArticles")) {
    const issueId = row.issueId ? issueMap.get(String(row.issueId)) : undefined;
    if (!issueId) continue;
    await db.magazineArticle.create({ data: { ...clean(row, [], ["issueId"]), issueId } as never });
    bump("magazineArticles");
  }

  for (const row of rows(content, "customForms")) {
    const slug = await uniqueSlug(
      (s) => db.customForm.findUnique({ where: { slug: s }, select: { id: true } }),
      String(row.slug || row.titleEn || "form")
    );
    await db.customForm.create({
      data: { ...clean(row, ["closesAt"], ["slug"]), slug } as never,
    });
    bump("customForms");
  }

  const pollMap = new Map<string, string>();
  for (const row of rows(content, "polls")) {
    const made = await db.poll.create({ data: clean(row, ["closesAt"]) as never });
    if (row.id) pollMap.set(String(row.id), made.id);
    bump("polls");
  }
  for (const row of rows(content, "pollOptions")) {
    const pollId = row.pollId ? pollMap.get(String(row.pollId)) : undefined;
    if (!pollId) continue;
    await db.pollOption.create({ data: { pollId, label: String(row.label || "") } });
    bump("pollOptions");
  }

  await logActivity(
    session,
    "content.import",
    Object.entries(created).map(([k, v]) => `${k}:${v}`).join(", ")
  );
  return Response.json({ ok: true, created });
}
