import { notFound, redirect } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/mail";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Certificate" };

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireUser();
  if (!session) redirect("/login");
  const certificate = await db.certificate.findUnique({
    where: { id },
    include: { registration: { include: { segment: { include: { event: true } } } } },
  });
  if (!certificate) notFound();
  if (certificate.registration.userId !== session.id && session.role === "participant") notFound();
  const s = await getSettings();
  const verifyUrl = `${siteUrl()}/verify-certificate?code=${certificate.code}`;

  return (
    <div className="py-10">
      <div
        className="card relative mx-auto flex aspect-[1.414/1] max-w-3xl flex-col items-center justify-center overflow-hidden p-10 text-center"
        style={
          s.certificateBackground
            ? {
                backgroundImage: `url(${s.certificateBackground})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : {}
        }
      >
        <p className="text-sm font-bold uppercase tracking-widest" style={{ color: "var(--color-primary)" }}>
          {s.clubName}
        </p>
        <h1 className="mt-2 text-4xl font-bold">Certificate</h1>
        <p className="mt-6">This is to certify that</p>
        <p className="mt-2 text-3xl font-bold">{certificate.recipientName}</p>
        <p className="mt-4 max-w-xl">
          participated in <b>{certificate.segmentTitle}</b> at{" "}
          <b>{certificate.registration.segment.event.titleEn}</b>.
        </p>
        <p className="mt-4 text-sm" style={{ color: "var(--color-muted)" }}>
          Issued {certificate.issuedAt.toLocaleDateString()}
        </p>
        <div className="mt-6 flex items-end justify-between self-stretch">
          <p className="font-mono text-xs">{certificate.code}</p>
          <QRCodeSVG value={verifyUrl} size={84} />
        </div>
      </div>
      <div className="no-print mt-6 text-center">
        <PrintButton label="Download / Print certificate" />
        <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
          Anyone can verify this certificate with its code at the Verify Certificate page.
        </p>
      </div>
    </div>
  );
}
