import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { GroupActionButton } from "../GroupsClient";
export const dynamic = "force-dynamic";
export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("groups");
  const { id } = await params;
  const [user, group] = await Promise.all([requireUser(),
    db.group.findUnique({ where: { id }, include: { members: { orderBy: { joinedAt: "asc" } } } })]);
  if (!group) notFound();
  const mine = user ? group.members.find((m) => m.userId === user.id) : undefined;
  const canSeeMembers = group.privacy === "public" || mine?.status === "active" || user?.role === "admin";
  if (group.privacy !== "public" && !mine && user?.role !== "admin") {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <h1 className="text-3xl font-bold">{group.name}</h1>
        <p className="mt-2">This is a private group. {user ? "Request to join and the owner will review it." : "Log in to request to join."}</p>
        {user ? <p className="mt-4"><GroupActionButton groupId={group.id} action="join" label="Request to join" /></p>
          : <Link href="/login" className="btn mt-4 px-4 py-2 text-sm">Log in</Link>}
      </div>
    );
  }
  const people = await db.user.findMany({ where: { id: { in: group.members.map((m) => m.userId) } },
    select: { id: true, name: true, publicProfile: true } });
  const names = new Map(people.map((p) => [p.id, p]));
  const isOwner = mine?.role === "owner" || mine?.role === "moderator" || user?.role === "admin";
  const active = group.members.filter((m) => m.status === "active");
  const pending = group.members.filter((m) => m.status === "pending");
  return (
    <div className="mx-auto max-w-3xl py-10">
      <Link href="/groups" className="btn-outline px-3 py-1.5 text-sm">All groups</Link>
      <h1 className="mt-4 text-3xl font-bold">{group.name}</h1>
      <p className="capitalize" style={{ color: "var(--color-muted)" }}>{group.privacy} group · {active.length} member(s)</p>
      {group.description && <p className="mt-2">{group.description}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {user && !mine && <GroupActionButton groupId={group.id} action="join" label={group.privacy === "public" ? "Join group" : "Request to join"} />}
        {mine?.status === "pending" && <span className="text-sm font-medium">Your join request is pending.</span>}
        {mine?.status === "active" && mine.role !== "owner" && <GroupActionButton groupId={group.id} action="leave" label="Leave group" />}
        {!user && <Link href="/login" className="btn px-4 py-2 text-sm">Log in to join</Link>}
      </div>
      {isOwner && pending.length > 0 && (
        <>
          <h2 className="mt-8 text-2xl font-bold">Pending requests</h2>
          <ul className="mt-3 space-y-2">{pending.map((m) => (
            <li key={m.id} className="card flex flex-wrap items-center justify-between gap-2 p-4">
              <span className="font-semibold">{names.get(m.userId)?.name ?? "Member"}</span>
              <span className="flex gap-2">
                <GroupActionButton groupId={group.id} action="approve" userId={m.userId} label="Approve" />
                <GroupActionButton groupId={group.id} action="reject" userId={m.userId} label="Reject" />
              </span>
            </li>))}</ul>
        </>
      )}
      <h2 className="mt-8 text-2xl font-bold">Members</h2>
      {canSeeMembers ? (
        <ul className="mt-3 space-y-2">{active.map((m) => {
          const person = names.get(m.userId);
          return <li key={m.id} className="card p-4">
            <span className="font-semibold">{person?.publicProfile
              ? <Link href={`/members/${m.userId}`} className="hover:underline">{person.name}</Link>
              : person?.name ?? "Member"}</span>
            <span className="ml-2 capitalize text-sm" style={{ color: "var(--color-muted)" }}>{m.role}</span>
          </li>;
        })}</ul>
      ) : <p className="mt-2">Join the group to see its members.</p>}
    </div>
  );
}
