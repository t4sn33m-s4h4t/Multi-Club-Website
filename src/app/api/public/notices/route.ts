import { db } from "@/lib/db";
import { paged, pagination, publicApiGuard } from "../_lib";

/**
 * GET /api/public/notices?page=1&perPage=20
 * Published, unexpired notices, pinned first. See _lib.ts for rules.
 */
export async function GET(req: Request) {
  const blocked = await publicApiGuard(req, "notices");
  if (blocked) return blocked;
  const { page, perPage, skip } = pagination(req);
  const now = new Date();
  const where = {
    published: true,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
  const [total, notices] = await Promise.all([
    db.notice.count({ where }),
    db.notice.findMany({
      where,
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      skip,
      take: perPage,
      select: {
        id: true, titleEn: true, titleBn: true, bodyEn: true, bodyBn: true,
        pinned: true, expiresAt: true, createdAt: true,
      },
    }),
  ]);
  return paged(notices, total, page, perPage);
}
