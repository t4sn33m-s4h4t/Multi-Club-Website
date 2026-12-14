import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { RESOURCES } from "@/lib/resources";
import { getSettings } from "@/lib/settings";
import { isFeatureOn } from "@/lib/features";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) redirect("/login");
  const settings = await getSettings();
  const on = (key?: string) => !key || isFeatureOn(settings, key);
  const links = [
    ["/admin", "Dashboard"],
    ["/admin/participants", "Participants"],
    ...RESOURCES.filter(
      (r) => (!r.adminOnly || session.role === "admin") && on(r.feature)
    ).map(
      (r) => [`/admin/${r.slug}`, r.label] as [string, string]
    ),
    ...(on("finance") || on("budget") ? [["/admin/money", "Money Centre"] as [string, string]] : []),
    ...(on("emailCampaigns") ? [["/admin/campaigns", "Email Campaigns"] as [string, string]] : []),
    ...(on("forms") ? [["/admin/forms", "Form Responses"] as [string, string]] : []),
    ...(on("crm") ? [["/admin/crm", "Contacts (CRM)"] as [string, string]] : []),
    ...(on("engagement") ? [["/admin/engagement", "Engagement"] as [string, string]] : []),
    ...(on("events") ? [["/admin/events-tools", "Event Tools"] as [string, string]] : []),
    ...(on("badges") ? [["/admin/badges", "Print Badges"] as [string, string]] : []),
    ["/admin/media", "Media Library"],
    ["/admin/customizer", "Customizer"],
    ["/admin/themes", "Themes"],
    ["/admin/modules", "Modules"],
    ...(session.role === "admin"
      ? ([
          ["/admin/roles", "Roles & Capabilities"],
          ["/admin/import-export", "Import / Export"],
          ["/admin/health", "Site Health"],
        ] as [string, string][])
      : []),
    ["/admin/activity", "Activity Log"],
    ["/admin/trash", "Trash"],
    ...(session.role === "admin" ? [["/admin/settings", "Settings"] as [string, string]] : []),
  ];
  return (
    <div className="grid gap-6 py-8 lg:grid-cols-[220px_1fr]">
      <aside className="no-print">
        <p className="font-bold">Admin Panel</p>
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          {session.name} ({session.role})
        </p>
        <nav className="mt-4 space-y-1">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="block rounded px-3 py-2 text-sm font-medium hover:opacity-70"
              style={{ background: "var(--color-line)" }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
