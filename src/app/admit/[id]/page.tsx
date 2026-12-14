import { notFound, redirect } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import PrintButton from "@/components/PrintButton";
import { requireFeature } from "@/lib/features";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admit Card" };

export default async function AdmitCardPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("events");
  const { id } = await params;
  const session = await requireUser();
  if (!session) redirect("/login");
  const registration = await db.registration.findUnique({
    where: { id },
    include: { user: true, segment: { include: { event: true } } },
  });
  if (!registration) notFound();
  if (registration.userId !== session.id && session.role === "participant") notFound();
  const s = await getSettings();

  return (
    <div className="py-10">
      <div className="card mx-auto max-w-md p-8 text-center">
        {s.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.logoUrl} alt="" className="mx-auto mb-3 h-16 w-16 rounded-full object-cover" />
        )}
        <p className="text-sm font-bold uppercase tracking-wide" style={{ color: "var(--color-primary)" }}>
          {s.clubName}
        </p>
        <h1 className="mt-1 text-2xl font-bold">Admit Card</h1>
        <p className="mt-4 text-xl font-bold">{registration.user.name}</p>
        {registration.teamName && <p>Team: {registration.teamName}</p>}
        <p className="mt-2">{registration.segment.event.titleEn}</p>
        <p className="font-semibold">{registration.segment.titleEn}</p>
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          Payment: {registration.paymentStatus}
          {registration.segment.event.startDate
            ? ` · ${registration.segment.event.startDate.toLocaleDateString()}`
            : ""}
          {registration.segment.event.location ? ` · ${registration.segment.event.location}` : ""}
        </p>
        <div className="mt-6 flex justify-center">
          <QRCodeSVG value={registration.entryCode} size={190} />
        </div>
        <p className="mt-3 font-mono text-sm">{registration.entryCode}</p>
        <p className="mt-2 text-xs" style={{ color: "var(--color-muted)" }}>
          Show this QR code at the entry booth. It works once.
        </p>
      </div>
      <div className="no-print mt-6 text-center">
        <PrintButton label="Download / Print admit card" />
      </div>
    </div>
  );
}
