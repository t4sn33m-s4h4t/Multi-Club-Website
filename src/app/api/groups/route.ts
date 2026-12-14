import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { notifyUser } from "@/lib/notify";
import { jsonError, rateLimit } from "@/lib/util";

// POST {action:"create",name,description,privacy} | {action:"join",groupId}
//      {action:"approve"|"reject",groupId,userId} (owner/moderator) | {action:"leave",groupId}
export async function POST(req: Request) {
  const guard = await featureGuard("groups"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  if (action === "create") {
    if (!rateLimit(`group:${user.id}`, 5, 60_000)) return jsonError("Slow down a little.", 429);
    const name = String(body.name || "").trim().slice(0, 120);
    if (!name) return jsonError("Group name is required.");
    const group = await db.group.create({ data: { name,
      description: String(body.description || "").trim().slice(0, 1000),
      privacy: body.privacy === "public" ? "public" : "private", createdBy: user.id } });
    await db.groupMember.create({ data: { groupId: group.id, userId: user.id, role: "owner", status: "active" } });
    return Response.json({ ok: true, group }, { status: 201 });
  }
  const groupId = String(body?.groupId || "");
  const group = await db.group.findUnique({ where: { id: groupId } });
  if (!group) return jsonError("Group not found.", 404);
  const mine = await db.groupMember.findUnique({ where: { groupId_userId: { groupId, userId: user.id } } });
  if (action === "join") {
    if (mine) return jsonError(mine.status === "active" ? "You are already a member." : "Your request is pending.");
    const status = group.privacy === "public" ? "active" : "pending";
    await db.groupMember.create({ data: { groupId, userId: user.id, role: "member", status } });
    if (status === "pending" && group.createdBy && group.createdBy !== user.id)
      await notifyUser(group.createdBy, `Join request for ${group.name}`, `${user.name} asked to join.`, `/groups/${groupId}`);
    return Response.json({ ok: true, status }, { status: 201 });
  }
  if (action === "leave") {
    if (!mine) return jsonError("You are not a member.");
    if (mine.role === "owner") return jsonError("The owner cannot leave. Ask an admin to remove the group.");
    await db.groupMember.delete({ where: { id: mine.id } });
    return Response.json({ ok: true });
  }
  if (action === "approve" || action === "reject") {
    const isOwner = mine?.role === "owner" || mine?.role === "moderator" || user.role === "admin";
    if (!isOwner) return jsonError("Only the group owner can do this.", 403);
    const targetId = String(body.userId || "");
    const target = await db.groupMember.findUnique({ where: { groupId_userId: { groupId, userId: targetId } } });
    if (!target || target.status !== "pending") return jsonError("No pending request from that member.", 404);
    if (action === "approve") {
      await db.groupMember.update({ where: { id: target.id }, data: { status: "active" } });
      await notifyUser(targetId, `Welcome to ${group.name}`, "Your join request was approved.", `/groups/${groupId}`);
    } else await db.groupMember.delete({ where: { id: target.id } });
    return Response.json({ ok: true });
  }
  return jsonError("Unknown action.");
}
