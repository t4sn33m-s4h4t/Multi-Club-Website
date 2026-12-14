import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import PrintButton from "@/components/PrintButton";
export const dynamic = "force-dynamic";
export const metadata = { title: "Print Badges" };

export default async function BadgesPage({ searchParams }:
  { searchParams: Promise<{ segmentId?: string; kind?: string }> }) {
  await requireFeature("badges");
  const { segmentId = "", kind = "participants" } = await searchParams;
  const settings = await getSettings();
  const segments = await db.segment.findMany({
    include: { event: true }, orderBy: { titleEn: "asc" },
  });
  interface Badge { key: string; name: string; line1: string; line2: string; code: string }
  let badges: Badge[] = [];
  if (kind === "volunteers") {
    const [staff, ambassadors] = await Promise.all([
      db.user.findMany({ where: { role: { in: ["booth", "judge", "moderator"] } }, orderBy: { name: "asc" } }),
      db.ambassador.findMany({ where: { status: "approved" }, orderBy: { name: "asc" } }),
    ]);
    badges = [
      ...staff.map((u) => ({
        key: `u-${u.id}`, name: u.name,
        line1: u.role === "booth" ? "Volunteer" : u.role[0].toUpperCase() + u.role.slice(1),
        line2: u.institution ?? "", code: u.memberCode || u.id,
      })),
      ...ambassadors.map((a) => ({
        key: `a-${a.id}`, name: a.name, line1: "Ambassador",
        line2: a.institution, code: a.referralCode || a.id,
      })),
    ];
  } else {
    const registrations = await db.registration.findMany({
      where: segmentId ? { segmentId } : {},
      include: { user: true, segment: { include: { event: true } } },
      orderBy: [{ segmentId: "asc" }, { createdAt: "asc" }],
      take: 1000,
    });
    badges = registrations.map((r) => ({
      key: r.id,
      name: r.teamName || r.user.name,
      line1: r.segment.titleEn,
      line2: [r.segment.event.titleEn, r.teamName ? r.user.name : r.user.institution ?? ""].filter(Boolean).join(" · "),
      code: r.entryCode,
    }));
  }
  return (
    <div>
      <div className="no-print">
        <h1 className="text-3xl font-bold">Print Badges</h1>
        <form className="mt-5 flex flex-wrap items-end gap-3" method="get">
          <div><label className="label">Who</label>
            <select className="input" name="kind" defaultValue={kind}>
              <option value="participants">Participants</option>
              <option value="volunteers">Volunteers & staff</option>
            </select></div>
          <div><label className="label">Segment</label>
            <select className="input" name="segmentId" defaultValue={segmentId}>
              <option value="">All segments</option>
              {segments.map((s) => <option key={s.id} value={s.id}>{s.event.titleEn} · {s.titleEn}</option>)}
            </select></div>
          <button className="btn-outline">Filter</button>
          <PrintButton label={`Print ${badges.length} badge(s)`} />
        </form>
        <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
          Segment filter applies to participants. Volunteers include booth, judge and moderator accounts plus approved ambassadors.
        </p>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <div key={badge.key} className="card p-5 text-center" style={{ breakInside: "avoid" }}>
            <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--color-primary)" }}>{settings.clubName}</p>
            <p className="mt-2 text-xl font-bold">{badge.name}</p>
            <p className="font-semibold">{badge.line1}</p>
            {badge.line2 && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{badge.line2}</p>}
            <div className="mt-3 flex justify-center"><QRCodeSVG value={badge.code} size={110} /></div>
            <p className="mt-2 font-mono text-xs">{badge.code}</p>
          </div>
        ))}
        {badges.length === 0 && <p className="no-print">No badges match this filter.</p>}
      </div>
    </div>
  );
}
