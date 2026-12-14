import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import PayInstallmentForm from "./PayInstallmentForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Installments" };

export default async function InstallmentsPage() {
  await requireFeature("installments");
  const session = await getSession();
  if (!session) {
    return (
      <div className="py-10">
        <h1 className="text-3xl font-bold">Installments</h1>
        <p className="mt-3">Login to see your installment plans.</p>
        <Link href="/login" className="btn mt-4">Login</Link>
      </div>
    );
  }
  const [plans, settings] = await Promise.all([
    db.installmentPlan.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      include: { installments: { orderBy: { seq: "asc" } } },
    }),
    getSettings(),
  ]);
  // Segment titles for linked registrations.
  const regIds = plans.map((p) => p.registrationId).filter(Boolean);
  const regs = regIds.length
    ? await db.registration.findMany({
        where: { id: { in: regIds } },
        select: { id: true, segment: { select: { titleEn: true } } },
      })
    : [];
  const titleByReg = new Map(regs.map((r) => [r.id, r.segment.titleEn]));
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">My Installments</h1>
      {settings.paymentInstructions && (
        <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{settings.paymentInstructions}</p>
      )}
      <div className="mt-6 space-y-6">
        {plans.map((plan) => {
          const paid = plan.installments
            .filter((i) => i.status === "verified")
            .reduce((s, i) => s + i.amount, 0);
          return (
            <article key={plan.id} className="card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold">
                  {titleByReg.get(plan.registrationId) ?? "Installment plan"}
                </h2>
                <span className="text-sm">
                  {paid.toLocaleString()} of {plan.totalAmount.toLocaleString()} paid - {plan.status}
                </span>
              </div>
              <ul className="mt-4 space-y-3">
                {plan.installments.map((inst) => (
                  <li key={inst.id} className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                      Part {inst.seq} of {plan.parts} - <strong>{inst.amount.toLocaleString()}</strong>
                      {inst.dueDate ? ` - due ${inst.dueDate.toLocaleDateString()}` : ""}
                      <span className="ml-2 rounded px-2 py-0.5 text-xs font-semibold" style={{ background: "var(--color-line)" }}>
                        {inst.status}
                      </span>
                    </span>
                    {(inst.status === "due" || inst.status === "rejected") && (
                      <PayInstallmentForm installmentId={inst.id} />
                    )}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
        {plans.length === 0 && <p>You have no installment plans. Ask the club office if you need one.</p>}
      </div>
    </div>
  );
}
