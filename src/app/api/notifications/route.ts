import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
export async function GET() {
  const guard = await featureGuard("notifications"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  const [notifications, unreadCount] = await Promise.all([
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.notification.count({ where: { userId: user.id, read: false } }),
  ]);
  return Response.json({ notifications, unreadCount });
}
