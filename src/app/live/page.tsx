import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import LiveFeed from "./LiveFeed";
export const dynamic = "force-dynamic";
export const metadata = { title: "Live Updates" };
export default async function LivePage() {
  await requireFeature("liveTimeline");
  const session = await getSession();
  const updates = await db.liveUpdate.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Live Updates</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>Latest news from the venue. Refreshes automatically.</p>
      <LiveFeed
        canPost={session?.role === "admin" || session?.role === "moderator"}
        initial={updates.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
      />
    </div>
  );
}
