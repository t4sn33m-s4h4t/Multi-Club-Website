import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { BackToInbox, Composer, Thread } from "./MessagesClient";
export const dynamic = "force-dynamic";
export const metadata = { title: "Messages" };
export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  await requireFeature("messaging");
  const user = await requireUser();
  if (!user) redirect("/login");
  const { to } = await searchParams;
  if (to && to !== user.id) {
    const other = await db.user.findUnique({ where: { id: to }, select: { id: true, name: true, role: true } });
    if (other) {
      const messages = await db.directMessage.findMany({
        where: { OR: [{ senderId: user.id, receiverId: to }, { senderId: to, receiverId: user.id }] },
        orderBy: { createdAt: "asc" }, take: 500 });
      await db.directMessage.updateMany({ where: { senderId: to, receiverId: user.id, read: false }, data: { read: true } });
      return (
        <div className="mx-auto max-w-3xl py-10">
          <BackToInbox />
          <h1 className="mt-4 text-3xl font-bold">{other.name}</h1>
          <p className="capitalize" style={{ color: "var(--color-muted)" }}>{other.role}</p>
          <Thread meId={user.id} messages={messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() }))} />
          <Composer receiverId={other.id} receiverName={other.name} />
        </div>
      );
    }
  }
  const all = await db.directMessage.findMany({
    where: { OR: [{ senderId: user.id }, { receiverId: user.id }] }, orderBy: { createdAt: "desc" }, take: 1000 });
  const seen = new Map<string, (typeof all)[number]>(); const unread = new Map<string, number>();
  for (const m of all) {
    const otherId = m.senderId === user.id ? m.receiverId : m.senderId;
    if (!seen.has(otherId)) seen.set(otherId, m);
    if (m.receiverId === user.id && !m.read) unread.set(otherId, (unread.get(otherId) || 0) + 1);
  }
  const people = await db.user.findMany({ where: { id: { in: [...seen.keys()] } }, select: { id: true, name: true } });
  const names = new Map(people.map((p) => [p.id, p.name]));
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Messages</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>Start a conversation from the <Link href="/directory" className="underline">member directory</Link>.</p>
      <div className="mt-6 space-y-3">
        {[...seen.entries()].map(([otherId, last]) => (
          <Link key={otherId} href={`/messages?to=${otherId}`} className="card block p-4 hover:opacity-90">
            <p className="font-bold">{names.get(otherId) ?? "Former member"}
              {(unread.get(otherId) || 0) > 0 && <span className="ml-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>{unread.get(otherId)} new</span>}</p>
            <p className="mt-1 truncate text-sm" style={{ color: "var(--color-muted)" }}>{last.senderId === user.id ? "You: " : ""}{last.body}</p>
            <p className="text-xs" style={{ color: "var(--color-muted)" }}>{last.createdAt.toLocaleString()}</p>
          </Link>
        ))}
        {seen.size === 0 && <p>No conversations yet.</p>}
      </div>
    </div>
  );
}
