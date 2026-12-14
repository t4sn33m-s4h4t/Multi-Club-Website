import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureOn } from "@/lib/features";
import { autoCloseExpired } from "@/app/auctions/_lib";
import {
  PaymentDecision,
  BudgetDecision,
  RaffleDrawButton,
  AuctionCloseButton,
} from "./MoneyActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Money Centre" };

export default async function AdminMoneyPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const [canVerify, canMoney, canReports, financeOn, budgetOn, rafflesOn, auctionsOn] =
    await Promise.all([
      can(session, "verify_payments"),
      can(session, "manage_money"),
      can(session, "view_reports"),
      featureOn("finance"),
      featureOn("budget"),
      featureOn("raffles"),
      featureOn("auctions"),
    ]);
  if (!canVerify && !canMoney && !canReports) redirect("/admin");

  if (auctionsOn) await autoCloseExpired();

  const pending = await db.payment.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  const grouped = financeOn
    ? await db.payment.groupBy({ by: ["kind", "status"], _sum: { amount: true }, _count: { _all: true } })
    : [];
  const segments = financeOn
    ? await db.segment.findMany({
        select: { id: true, titleEn: true, registrations: { select: { feeDue: true, paymentStatus: true } } },
      })
    : [];
  const [income, expense] = budgetOn
    ? await Promise.all([
        db.budgetEntry.aggregate({ where: { kind: "income" }, _sum: { amount: true } }),
        db.budgetEntry.aggregate({ where: { kind: "expense" }, _sum: { amount: true } }),
      ])
    : [null, null];
  const budgetRequests = budgetOn
    ? await db.budgetRequest.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" } })
    : [];
  const openRaffles = rafflesOn
    ? await db.raffle.findMany({
        where: { status: "open" },
        orderBy: { createdAt: "desc" },
        include: { tickets: { where: { status: "verified" }, select: { id: true } } },
      })
    : [];
  const openAuctions = auctionsOn
    ? await db.auction.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" } })
    : [];

  return (
    <div>
      <h1 className="text-2xl font-bold">Money Centre</h1>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Pending payments ({pending.length})</h2>
        <div className="mt-3 space-y-2">
          {pending.map((p) => (
            <div key={p.id} className="card flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="text-sm">
                <span className="mr-2 rounded px-2 py-0.5 text-xs font-semibold" style={{ background: "var(--color-line)" }}>
                  {p.kind}
                </span>
                <strong>{p.amount.toLocaleString()}</strong> from {p.payerName || "unknown"}
                {p.payerEmail ? ` (${p.payerEmail})` : ""}
                <br />
                <span style={{ color: "var(--color-muted)" }}>
                  Txn <span className="font-mono">{p.transactionId}</span>
                  {p.senderNumber ? ` - sender ${p.senderNumber}` : ""} - {p.createdAt.toLocaleString()}
                </span>
              </div>
              {canVerify ? <PaymentDecision paymentId={p.id} /> : <span className="text-sm">View only</span>}
            </div>
          ))}
          {pending.length === 0 && <p className="text-sm">Nothing waiting for verification.</p>}
        </div>
      </section>

      {financeOn && canReports && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Finance report</h2>
          <div className="card mt-3 overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="py-1 pr-4">Kind</th>
                  <th className="py-1 pr-4">Verified</th>
                  <th className="py-1 pr-4">Pending</th>
                  <th className="py-1">Rejected</th>
                </tr>
              </thead>
              <tbody>
                {[...new Set(grouped.map((g) => g.kind))].map((kind) => {
                  const cell = (status: string) => {
                    const g = grouped.find((x) => x.kind === kind && x.status === status);
                    return g ? `${(g._sum.amount ?? 0).toLocaleString()} (${g._count._all})` : "-";
                  };
                  return (
                    <tr key={kind}>
                      <td className="py-1 pr-4 font-semibold">{kind}</td>
                      <td className="py-1 pr-4">{cell("verified")}</td>
                      <td className="py-1 pr-4">{cell("pending")}</td>
                      <td className="py-1">{cell("rejected")}</td>
                    </tr>
                  );
                })}
                {grouped.length === 0 && (
                  <tr><td className="py-1" colSpan={4}>No payments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <h3 className="mt-5 font-bold">Per segment</h3>
          <div className="card mt-2 overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="py-1 pr-4">Segment</th>
                  <th className="py-1 pr-4">Registrations</th>
                  <th className="py-1 pr-4">Collected</th>
                  <th className="py-1 pr-4">Pending</th>
                  <th className="py-1">Unpaid</th>
                </tr>
              </thead>
              <tbody>
                {segments.map((s) => {
                  const sum = (status: string) =>
                    s.registrations.filter((r) => r.paymentStatus === status).reduce((a, r) => a + r.feeDue, 0);
                  return (
                    <tr key={s.id}>
                      <td className="py-1 pr-4 font-semibold">{s.titleEn}</td>
                      <td className="py-1 pr-4">{s.registrations.length}</td>
                      <td className="py-1 pr-4">{sum("paid").toLocaleString()}</td>
                      <td className="py-1 pr-4">{sum("pending").toLocaleString()}</td>
                      <td className="py-1">{sum("unpaid").toLocaleString()}</td>
                    </tr>
                  );
                })}
                {segments.length === 0 && (
                  <tr><td className="py-1" colSpan={5}>No segments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
            Full JSON report: GET /api/admin/finance
          </p>
        </section>
      )}

      {budgetOn && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Budget</h2>
          <p className="mt-2 text-sm">
            Income {(income?._sum.amount ?? 0).toLocaleString()} - Expense{" "}
            {(expense?._sum.amount ?? 0).toLocaleString()} - Balance{" "}
            <strong>{((income?._sum.amount ?? 0) - (expense?._sum.amount ?? 0)).toLocaleString()}</strong>
          </p>
          <h3 className="mt-4 font-bold">Pending budget requests ({budgetRequests.length})</h3>
          <div className="mt-2 space-y-2">
            {budgetRequests.map((r) => (
              <div key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-3">
                <div className="text-sm">
                  <strong>{r.title}</strong> - {r.amount.toLocaleString()} by {r.requesterName}
                  {r.reason && <><br /><span style={{ color: "var(--color-muted)" }}>{r.reason}</span></>}
                </div>
                {canMoney ? <BudgetDecision requestId={r.id} /> : <span className="text-sm">View only</span>}
              </div>
            ))}
            {budgetRequests.length === 0 && <p className="text-sm">No pending requests.</p>}
          </div>
        </section>
      )}

      {rafflesOn && canMoney && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Open raffles</h2>
          <div className="mt-3 space-y-2">
            {openRaffles.map((r) => (
              <div key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-3">
                <span className="text-sm">
                  <strong>{r.titleEn}</strong> - {r.tickets.length} verified tickets
                  {r.drawAt ? ` - draw ${r.drawAt.toLocaleString()}` : ""}
                </span>
                <RaffleDrawButton raffleId={r.id} />
              </div>
            ))}
            {openRaffles.length === 0 && <p className="text-sm">No open raffles.</p>}
          </div>
        </section>
      )}

      {auctionsOn && canMoney && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Open auctions</h2>
          <div className="mt-3 space-y-2">
            {openAuctions.map((a) => (
              <div key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-3">
                <span className="text-sm">
                  <strong>{a.titleEn}</strong> - current bid {Math.max(a.currentBid, a.startPrice).toLocaleString()}
                  {a.closesAt ? ` - closes ${a.closesAt.toLocaleString()}` : ""}
                </span>
                <AuctionCloseButton auctionId={a.id} />
              </div>
            ))}
            {openAuctions.length === 0 && <p className="text-sm">No open auctions.</p>}
          </div>
        </section>
      )}
    </div>
  );
}
