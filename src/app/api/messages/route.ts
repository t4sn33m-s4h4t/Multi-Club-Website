import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { notifyUser } from "@/lib/notify";
import { jsonError, rateLimit } from "@/lib/util";

// GET ?with=<userId> returns that thread and marks incoming messages read;
// without it, returns the conversation list.
export async function GET(req: Request) {
  const guard = await featureGuard("messaging"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  const withId = new URL(req.url).searchParams.get("with");
  if (withId) {
    const other = await db.user.findUnique({ where: { id: withId }, select: { id: true, name: true, role: true } });
    if (!other) return jsonError("Member not found.", 404);
    const messages = await db.directMessage.findMany({
      where: { OR: [{ senderId: user.id, receiverId: withId }, { senderId: withId, receiverId: user.id }] },
      orderBy: { createdAt: "asc" }, take: 500 });
    await db.directMessage.updateMany({ where: { senderId: withId, receiverId: user.id, read: false }, data: { read: true } });
    return Response.json({ with: other, messages });
  }
  const all = await db.directMessage.findMany({
    where: { OR: [{ senderId: user.id }, { receiverId: user.id }] }, orderBy: { createdAt: "desc" }, take: 1000 });
  const seen = new Map<string, (typeof all)[number]>();
  const unread = new Map<string, number>();
  for (const m of all) {
    const otherId = m.senderId === user.id ? m.receiverId : m.senderId;
    if (!seen.has(otherId)) seen.set(otherId, m);
    if (m.receiverId === user.id && !m.read) unread.set(otherId, (unread.get(otherId) || 0) + 1);
  }
  const people = await db.user.findMany({ where: { id: { in: [...seen.keys()] } }, select: { id: true, name: true, role: true } });
  const names = new Map(people.map((p) => [p.id, p]));
  const conversations = [...seen.entries()].map(([otherId, last]) => ({
    with: names.get(otherId) ?? { id: otherId, name: "Former member", role: "" },
    lastMessage: last, unread: unread.get(otherId) || 0 }));
  return Response.json({ conversations, unreadCount: [...unread.values()].reduce((a, b) => a + b, 0) });
}

export async function POST(req: Request) {
  const guard = await featureGuard("messaging"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  if (!rateLimit(`dm:${user.id}`, 30, 60_000)) return jsonError("Too many messages. Wait a minute.", 429);
  const body = await req.json().catch(() => null);
  const receiverId = String(body?.receiverId || "");
  const text = String(body?.body || "").trim().slice(0, 4000);
  if (!receiverId || !text) return jsonError("Receiver and message are required.");
  if (receiverId === user.id) return jsonError("You cannot message yourself.");
  const receiver = await db.user.findUnique({ where: { id: receiverId }, select: { id: true, name: true } });
  if (!receiver) return jsonError("Member not found.", 404);
  const message = await db.directMessage.create({ data: { senderId: user.id, receiverId, body: text } });
  await notifyUser(receiverId, `New message from ${user.name}`, text.slice(0, 140), `/messages?to=${user.id}`);
  return Response.json({ ok: true, message }, { status: 201 });
}
