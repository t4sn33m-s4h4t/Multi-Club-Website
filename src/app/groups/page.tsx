import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { CreateGroupForm } from "./GroupsClient";
export const dynamic = "force-dynamic";
export const metadata = { title: "Groups" };
export default async function GroupsPage() {
  await requireFeature("groups");
  const user = await requireUser();
  const groups = await db.group.findMany({ orderBy: { createdAt: "desc" },
    include: { members: { select: { userId: true, status: true } } } });
  const visible = groups.filter((g) => g.privacy === "public"
    || (user && g.members.some((m) => m.userId === user.id)));
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Groups</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {visible.map((g) => {
          const mine = user ? g.members.find((m) => m.userId === user.id) : undefined;
          return (
            <Link key={g.id} href={`/groups/${g.id}`} className="card block p-5 hover:opacity-90">
              <p className="font-bold">{g.name}
                <span className="ml-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>{g.privacy}</span>
                {mine && <span className="ml-2 text-xs" style={{ color: "var(--color-muted)" }}>{mine.status === "active" ? "Member" : "Request pending"}</span>}</p>
              {g.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{g.description}</p>}
              <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>{g.members.filter((m) => m.status === "active").length} member(s)</p>
            </Link>
          );
        })}
      </div>
      {visible.length === 0 && <p className="mt-6">No groups yet.</p>}
      {user ? <CreateGroupForm /> : <p className="mt-6"><Link href="/login" className="underline">Log in</Link> to create or join a group.</p>}
    </div>
  );
}
