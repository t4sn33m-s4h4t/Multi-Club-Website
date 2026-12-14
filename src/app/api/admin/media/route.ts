import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity } from "@/lib/util";

/**
 * Media library API. Capability: manage_content.
 * GET ?q=&type=image|document  -> { items }
 * POST { url, filename?, altText?, caption? }  -> add by URL
 * PATCH { id, altText?, caption?, filename? }  -> edit metadata
 * DELETE ?id=  -> usage check; if the URL is used anywhere and
 *                 confirm=1 is not sent, returns 409 { usages }
 * DELETE ?id=&confirm=1 -> deletes the library record
 */
export async function GET(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const type = url.searchParams.get("type") || "";
  const items = await db.mediaItem.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { filename: { contains: q } },
              { altText: { contains: q } },
              { caption: { contains: q } },
              { url: { contains: q } },
            ],
          }
        : {}),
      ...(type === "image"
        ? { mimeType: { startsWith: "image/" } }
        : type === "document"
          ? { NOT: { mimeType: { startsWith: "image/" } } }
          : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return Response.json({ items });
}

export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const mediaUrl = String(body?.url || "").trim();
  if (!mediaUrl) return jsonError("URL required. Use the upload button for files.");
  const item = await db.mediaItem.create({
    data: {
      url: mediaUrl,
      filename: String(body?.filename || mediaUrl.split("/").pop() || ""),
      altText: String(body?.altText || ""),
      caption: String(body?.caption || ""),
      mimeType: String(body?.mimeType || guessMime(mediaUrl)),
      sizeBytes: Number(body?.sizeBytes) || 0,
      uploadedBy: session.name,
    },
  });
  await logActivity(session, "media.add", item.filename);
  return Response.json({ ok: true, item });
}

export async function PATCH(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id || "");
  if (!id) return jsonError("Media id required.");
  const data: Record<string, string> = {};
  for (const key of ["altText", "caption", "filename"] as const) {
    if (body && key in body) data[key] = String(body[key] ?? "");
  }
  const item = await db.mediaItem.update({ where: { id }, data }).catch(() => null);
  if (!item) return jsonError("Media item not found.", 404);
  return Response.json({ ok: true, item });
}

export async function DELETE(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;
  const url = new URL(req.url);
  const id = url.searchParams.get("id") || "";
  const confirm = url.searchParams.get("confirm") === "1";
  if (!id) return jsonError("Media id required.");
  const item = await db.mediaItem.findUnique({ where: { id } });
  if (!item) return jsonError("Media item not found.", 404);

  const usages = await findUsages(item.url);
  if (usages.length > 0 && !confirm) {
    return Response.json(
      {
        error: "This file is used on the site. Deleting the library record will not remove it from those places, but the file may break if it is also removed from storage.",
        usages,
        needsConfirm: true,
      },
      { status: 409 }
    );
  }
  await db.mediaItem.delete({ where: { id } });
  await logActivity(session, "media.delete", item.filename || item.url);
  return Response.json({ ok: true, usages });
}

function guessMime(url: string): string {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif",
    webp: "image/webp", svg: "image/svg+xml", pdf: "application/pdf",
  };
  return map[ext] || "";
}

/** Search the main content tables for a media URL. */
async function findUsages(mediaUrl: string): Promise<string[]> {
  if (!mediaUrl) return [];
  const contains = { contains: mediaUrl };
  const [pages, posts, events, gallery, sponsors, products, committee, magazine, achievements, documents, settings] =
    await Promise.all([
      db.page.count({ where: { OR: [{ bodyEn: contains }, { bodyBn: contains }, { blocks: contains }] } }),
      db.blogPost.count({ where: { OR: [{ coverUrl: mediaUrl }, { bodyEn: contains }, { blocks: contains }] } }),
      db.event.count({ where: { OR: [{ bannerUrl: mediaUrl }, { descriptionEn: contains }] } }),
      db.galleryImage.count({ where: { imageUrl: mediaUrl } }),
      db.sponsor.count({ where: { logoUrl: mediaUrl } }),
      db.product.count({ where: { imageUrl: mediaUrl } }).catch(() => 0),
      db.committeeMember.count({ where: { photoUrl: mediaUrl } }),
      db.magazineIssue.count({ where: { OR: [{ coverUrl: mediaUrl }, { pdfUrl: mediaUrl }] } }),
      db.achievement.count({ where: { imageUrl: mediaUrl } }),
      db.documentResource.count({ where: { fileUrl: mediaUrl } }),
      getSettings().then((s) =>
        [s.logoUrl, s.certificateBackground].filter((v) => v === mediaUrl).length
      ),
    ]);
  const found: [string, number][] = [
    ["pages", pages], ["blog posts", posts], ["events", events],
    ["gallery images", gallery], ["sponsors", sponsors], ["products", products],
    ["committee members", committee], ["magazine issues", magazine],
    ["achievements", achievements], ["documents", documents], ["site settings", settings],
  ];
  return found.filter(([, n]) => n > 0).map(([label, n]) => `${label} (${n})`);
}
