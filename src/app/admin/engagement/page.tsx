import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { requireFeature } from "@/lib/features";
import { buildEngagementReport } from "@/app/api/engagement/report";
export const dynamic = "force-dynamic";

function Table({ title, rows }: { title: string; rows: { id: string; name: string; email: string; role: string; points: number; registrations: number; lastActivityAt: string | null }[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{title} ({rows.length})</h2>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="card flex flex-wrap justify-between gap-2 p-4">
            <p className="font-bold">{r.name} <span className="text-sm font-normal" style={{ color: "var(--color-muted)" }}>{r.email} · {r.role}</span></p>
            <p className="text-sm">{r.registrations} registration(s) · {r.points} points{r.lastActivityAt ? ` · last active ${new Date(r.lastActivityAt).toLocaleDateString()}` : " · no activity"}</p>
          </div>
        ))}
        {rows.length === 0 && <p>None.</p>}
      </div>
    </section>
  );
}

export default async function AdminEngagementPage() {
  await requireFeature("engagement");
  const user = await requireUser();
  if (!user || !(await can(user, "view_reports")))
    return <p>You do not have permission to view reports.</p>;
  const report = await buildEngagementReport();
  return (
    <div>
      <h1 className="text-2xl font-bold">Engagement Report</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="card p-4"><p className="text-2xl font-bold">{report.totals.users}</p><p className="text-sm">Total users</p></div>
        <div className="card p-4"><p className="text-2xl font-bold">{report.totals.active30d}</p><p className="text-sm">Active in last 30 days</p></div>
        <div className="card p-4"><p className="text-2xl font-bold">{report.totals.atRisk}</p><p className="text-sm">At risk (unpaid, quiet 60+ days)</p></div>
        <div className="card p-4"><p className="text-2xl font-bold">{report.totals.registrations}</p><p className="text-sm">Registrations</p></div>
      </div>
      <p className="mt-4 text-sm">Users by role: {Object.entries(report.byRole).map(([role, n]) => `${role}: ${n}`).join(" · ") || "none"}</p>
      <Table title="Top participants" rows={report.topParticipants} />
      <Table title="Active users (last 30 days)" rows={report.activeUsers} />
      <Table title="At-risk members" rows={report.atRisk} />
    </div>
  );
}
