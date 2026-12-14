import { db } from "@/lib/db";
import { paged, pagination, publicApiGuard } from "../_lib";

/**
 * GET /api/public/posts?page=1&perPage=20
 * Published, public blog posts (scheduled posts appear once their
 * publish time passes), newest first. See _lib.ts for API key rules.
 */
export async function GET(req: Request) {
  const blocked = await publicApiGuard(req, "blog");
  if (blocked) return blocked;
  const { page, perPage, skip } = pagination(req);
  const now = new Date();
  const where = {
    published: true,
    status: "published",
    visibility: "public",
    OR: [{ publishAt: null }, { publishAt: { lte: now } }],
  };
  const [total, posts] = await Promise.all([
    db.blogPost.count({ where }),
    db.blogPost.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: perPage,
      select: {
        id: true, slug: true, titleEn: true, titleBn: true, bodyEn: true,
        coverUrl: true, createdAt: true, updatedAt: true,
        category: { select: { nameEn: true, slug: true } },
      },
    }),
  ]);
  return paged(posts, total, page, perPage);
}
