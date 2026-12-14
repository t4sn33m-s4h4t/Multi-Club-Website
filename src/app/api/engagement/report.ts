import { db } from "@/lib/db";

const DAY = 24 * 60 * 60 * 1000;

export async function buildEngagementReport() {
  const now = Date.now();
  const since30 = new Date(now - 30 * DAY);
  const since60 = new Date(now - 60 * DAY);
  const [users, registrations, notifications, messages] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, email: true, role: true, points: true, createdAt: true } }),
    db.registration.findMany({ select: { userId: true, paymentStatus: true, createdAt: true } }),
    db.notification.findMany({ select: { userId: true, createdAt: true } }),
    db.directMessage.findMany({ select: { senderId: true, receiverId: true, createdAt: true } }).catch(() => []),
  ]);

  const lastActivity = new Map<string, number>();
  const touch = (userId: string, at: Date) => {
    if (!userId) return;
    const t = at.getTime();
    if (t > (lastActivity.get(userId) ?? 0)) lastActivity.set(userId, t);
  };
  for (const r of registrations) touch(r.userId, r.createdAt);
  for (const n of notifications) touch(n.userId, n.createdAt);
  for (const m of messages) { touch(m.senderId, m.createdAt); touch(m.receiverId, m.createdAt); }

  const regCount = new Map<string, number>();
  const paidUsers = new Set<string>();
  const unpaidUsers = new Set<string>();
  for (const r of registrations) {
    regCount.set(r.userId, (regCount.get(r.userId) ?? 0) + 1);
    if (r.paymentStatus === "paid") paidUsers.add(r.userId);
    if (r.paymentStatus === "unpaid") unpaidUsers.add(r.userId);
  }

  const brief = (u: (typeof users)[number]) => ({
    id: u.id, name: u.name, email: u.email, role: u.role, points: u.points,
    registrations: regCount.get(u.id) ?? 0,
    lastActivityAt: lastActivity.has(u.id) ? new Date(lastActivity.get(u.id)!).toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  });

  const activeUsers = users
    .filter((u) => (lastActivity.get(u.id) ?? 0) >= since30.getTime())
    .map(brief)
    .sort((a, b) => (b.lastActivityAt ?? "").localeCompare(a.lastActivityAt ?? ""));

  // Registered before, nothing in 60 days, and still unpaid.
  const atRisk = users
    .filter((u) => {
      if (!regCount.has(u.id)) return false;
      if (paidUsers.has(u.id) || !unpaidUsers.has(u.id)) return false;
      const last = lastActivity.get(u.id);
      if (last !== undefined) return last < since60.getTime();
      return u.createdAt < since60;
    })
    .map(brief)
    .sort((a, b) => (a.lastActivityAt ?? "").localeCompare(b.lastActivityAt ?? ""));

  const byRole: Record<string, number> = {};
  for (const u of users) byRole[u.role] = (byRole[u.role] ?? 0) + 1;

  const topParticipants = users
    .filter((u) => regCount.has(u.id))
    .map(brief)
    .sort((a, b) => b.registrations - a.registrations || b.points - a.points)
    .slice(0, 20);

  return {
    generatedAt: new Date(now).toISOString(),
    totals: { users: users.length, active30d: activeUsers.length, atRisk: atRisk.length, registrations: registrations.length },
    byRole,
    activeUsers: activeUsers.slice(0, 100),
    atRisk: atRisk.slice(0, 100),
    topParticipants,
  };
}
