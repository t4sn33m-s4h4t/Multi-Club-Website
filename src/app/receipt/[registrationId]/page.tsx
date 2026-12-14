import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Receipt" };

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ registrationId: string }>;
}) {
  await requireFeature("finance");
  const { registrationId } = await params;
  const session = await requireUser();
  if (!session) {
    return (
      <div className="py-10">
        <h1 className="text-3xl font-bold">Receipt</h1>
        <p className="mt-3">Login to view your receipt.</p>
        <Link href="/login" className="btn mt-4">Login</Link>
      </div>
    );
  }
  const reg = await db.registration.findUnique({
    where: { id: registrationId },
    include: {
      user: { select: { name: true, email: true, institution: true } },
      segment: { select: { titleEn: true, event: { select: { titleEn: true } } } },
    },
  });
  if (!reg) notFound();
  const isOwner = reg.userId === session.id;
  const isStaff = await can(session, "view_reports");
  if (!isOwner && !isStaff) notFound();

  const settings = await getSettings();
  // Verified money tied to this registration: direct payments plus
  // verified installments on plans linked to it.
  const [direct, plans] = await Promise.all([
    db.payment.aggregate({
      where: { registrationId: reg.id, status: "verified", kind: { in: ["registration", "installment"] } },
      _sum: { amount: true },
    }),
    db.installmentPlan.findMany({
      where: { registrationId: reg.id },
      include: { installments: { where: { status: "verified" }, select: { amount: true } } },
    }),
  ]);
  const installmentPaid = plans.reduce(
    (s, p) => s + p.installments.reduce((a, i) => a + i.amount, 0),
    0
  );
  // Installment payments also create Payment rows; take the larger
  // figure instead of double counting.
  const paid = Math.max(direct._sum.amount ?? 0, installmentPaid);
  const due = Math.max(0, reg.feeDue - paid);
  const fullyPaid = reg.paymentStatus === "paid" || due === 0;

  return (
    <div className="py-10">
      <div className="card mx-auto max-w-2xl p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{settings.clubName}</h1>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              {fullyPaid ? "Payment Receipt" : "Invoice"}
            </p>
          </div>
          {reg.receiptNo && (
            <p className="text-right text-sm">
              Receipt No.
              <br />
              <span className="font-mono font-bold">{reg.receiptNo}</span>
            </p>
          )}
        </div>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Participant</dt><dd className="font-semibold">{reg.user.name}</dd></div>
          <div className="flex justify-between"><dt>Email</dt><dd>{reg.user.email}</dd></div>
          {reg.user.institution && (
            <div className="flex justify-between"><dt>Institution</dt><dd>{reg.user.institution}</dd></div>
          )}
          <div className="flex justify-between"><dt>Event</dt><dd>{reg.segment.event.titleEn}</dd></div>
          <div className="flex justify-between"><dt>Segment</dt><dd>{reg.segment.titleEn}</dd></div>
          {reg.teamName && (
            <div className="flex justify-between"><dt>Team</dt><dd>{reg.teamName}</dd></div>
          )}
          <div className="flex justify-between"><dt>Entry code</dt><dd className="font-mono">{reg.entryCode}</dd></div>
          <div className="flex justify-between"><dt>Payment status</dt><dd className="font-semibold">{reg.paymentStatus}</dd></div>
        </dl>
        <div className="mt-6 space-y-2 border-t pt-4" style={{ borderColor: "var(--color-line)" }}>
          <div className="flex justify-between"><span>Fee due</span><span>{reg.feeDue.toLocaleString()}</span></div>
          <div className="flex justify-between"><span>Amount paid (verified)</span><span className="font-bold">{paid.toLocaleString()}</span></div>
          {!fullyPaid && (
            <div className="flex justify-between text-lg font-bold">
              <span>Amount still due</span><span>{due.toLocaleString()}</span>
            </div>
          )}
        </div>
        {!fullyPaid && settings.paymentInstructions && (
          <p className="mt-4 text-sm" style={{ color: "var(--color-muted)" }}>
            {settings.paymentInstructions}
          </p>
        )}
        <p className="mt-6 text-xs" style={{ color: "var(--color-muted)" }}>
          Issued {new Date().toLocaleDateString()} by {settings.clubName}.
          {settings.contactEmail ? ` Questions: ${settings.contactEmail}` : ""}
        </p>
      </div>
      <div className="no-print mt-5 text-center">
        <PrintButton label={fullyPaid ? "Print receipt" : "Print invoice"} />
      </div>
    </div>
  );
}
