import Link from "next/link";
import { redirect } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { randomCode } from "@/lib/util";
import PrintButton from "@/components/PrintButton";
export const dynamic = "force-dynamic";
export const metadata = { title: "Membership Card" };
export default async function CardPage() {
  await requireFeature("membershipCard");
  const session = await requireUser();
  if (!session) redirect("/login");
  const [settings, found] = await Promise.all([getSettings(), db.user.findUnique({ where: { id: session.id } })]);
  if (!found) redirect("/login");
  let user = found;
  if (!user.memberCode) {
    // MCW-MEMBER-XXXX style code; retry on the rare unique collision.
    for (let attempt = 0; attempt < 5 && !user.memberCode; attempt++) {
      try {
        user = await db.user.update({ where: { id: user.id },
          data: { memberCode: `MCW-MEMBER-${randomCode("").replace(/^-/, "").split("-")[0]}` } });
      } catch { /* collision, try again */ }
    }
  }
  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="text-3xl font-bold">Membership Card</h1>
      <div className="card mt-6 p-6 text-center" style={{ borderColor: "var(--color-primary)", borderWidth: 2 }}>
        <p className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{settings.clubName}</p>
        <p className="mt-2 text-2xl font-bold">{user.name}</p>
        <p className="capitalize" style={{ color: "var(--color-muted)" }}>{user.role}{user.classCategory ? ` · ${user.classCategory}` : ""}</p>
        {user.institution && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{user.institution}</p>}
        <div className="mt-4 flex justify-center bg-white p-3">
          <QRCodeSVG value={user.memberCode || user.id} size={160} />
        </div>
        <p className="mt-3 font-mono font-bold">{user.memberCode}</p>
        <p className="text-xs" style={{ color: "var(--color-muted)" }}>Member since {user.createdAt.toLocaleDateString()}</p>
      </div>
      <div className="no-print mt-4 flex flex-wrap gap-2">
        <PrintButton label="Print card" />
        <a href="/api/wallet/google" className="btn-outline px-4 py-2 text-sm">Add to Google Wallet</a>
        <a href="/api/wallet/apple" className="btn-outline px-4 py-2 text-sm">Add to Apple Wallet</a>
        <Link href="/profile" className="btn-outline px-4 py-2 text-sm">My profile</Link>
      </div>
    </div>
  );
}
