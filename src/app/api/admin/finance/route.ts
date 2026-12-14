import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";

/** GET /api/admin/finance — totals by kind/status, per-segment, budget balance. */
export async function GET() {
  const guard = await featureGuard("finance");
  if (guard) return guard;
  const session = await requireUser();
  if (!session || !(await can(session, "view_reports"))) return jsonError("Not allowed.", 403);

  const grouped = await db.payment.groupBy({
    by: ["kind", "status"],
    _sum: { amount: true },
    _count: { _all: true },
  });
  const byKind: Record<string, Record<string, { total: number; count: number }>> = {};
  for (const g of grouped) {
    byKind[g.kind] ??= {};
    byKind[g.kind][g.status] = { total: g._sum.amount ?? 0, count: g._count._all };
  }

  const segments = await db.segment.findMany({
    select: {
      id: true, titleEn: true,
      registrations: { select: { feeDue: true, paymentStatus: true } },
    },
  });
  const perSegment = segments.map((s) => ({
    id: s.id,
    titleEn: s.titleEn,
    registrations: s.registrations.length,
    collected: s.registrations.filter((r) => r.paymentStatus === "paid").reduce((a, r) => a + r.feeDue, 0),
    pending: s.registrations.filter((r) => r.paymentStatus === "pending").reduce((a, r) => a + r.feeDue, 0),
    unpaid: s.registrations.filter((r) => r.paymentStatus === "unpaid").reduce((a, r) => a + r.feeDue, 0),
  }));

  const [donations, merch, income, expense, pendingPayments] = await Promise.all([
    db.donation.aggregate({ where: { status: "verified" }, _sum: { amount: true }, _count: { _all: true } }),
    db.order.aggregate({ where: { status: { in: ["verified", "delivered"] } }, _sum: { total: true }, _count: { _all: true } }),
    db.budgetEntry.aggregate({ where: { kind: "income" }, _sum: { amount: true } }),
    db.budgetEntry.aggregate({ where: { kind: "expense" }, _sum: { amount: true } }),
    db.payment.count({ where: { status: "pending" } }),
  ]);

  return Response.json({
    ok: true,
    byKind,
    perSegment,
    donations: { total: donations._sum.amount ?? 0, count: donations._count._all },
    merch: { total: merch._sum.total ?? 0, count: merch._count._all },
    budget: {
      income: income._sum.amount ?? 0,
      expense: expense._sum.amount ?? 0,
      balance: (income._sum.amount ?? 0) - (expense._sum.amount ?? 0),
    },
    pendingPayments,
  });
}
