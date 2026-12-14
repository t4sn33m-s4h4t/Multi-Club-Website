import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import NotificationsClient from "./NotificationsClient";
export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications" };
export default async function NotificationsPage() {
  await requireFeature("notifications");
  const user = await requireUser();
  if (!user) redirect("/login");
  const items = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Notifications</h1>
      <NotificationsClient items={items.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() }))} />
    </div>
  );
}
