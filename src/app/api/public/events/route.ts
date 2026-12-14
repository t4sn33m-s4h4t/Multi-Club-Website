import { db } from "@/lib/db";
import { paged, pagination, publicApiGuard } from "../_lib";

/**
 * GET /api/public/events?page=1&perPage=20
 * Published events, soonest first. See _lib.ts for API key rules.
 */
export async function GET(req: Request) {
  const blocked = await publicApiGuard(req, "events");
  if (blocked) return blocked;
  const { page, perPage, skip } = pagination(req);
  const where = { published: true, archived: false };
  const [total, events] = await Promise.all([
    db.event.count({ where }),
    db.event.findMany({
      where,
      orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
      skip,
      take: perPage,
      select: {
        id: true, titleEn: true, titleBn: true, descriptionEn: true,
        bannerUrl: true, location: true, venueName: true, venueAddress: true,
        startDate: true, endDate: true, prizePool: true, createdAt: true,
      },
    }),
  ]);
  return paged(events, total, page, perPage);
}
