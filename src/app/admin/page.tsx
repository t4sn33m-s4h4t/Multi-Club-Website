import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { APP_VERSION, UPDATE_GUIDE_URL, getSettings } from "@/lib/settings";
import { FEATURES, isFeatureOn } from "@/lib/features";
import VersionNotice from "@/components/VersionNotice";
import QuickDraft from "@/components/QuickDraft";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboard() {
  const session = await requireUser(["admin", "moderator"]);
  const settings = await getSettings();
  const on = (key: string) => isFeatureOn(settings, key);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [
    users, registrations, paid, pending, pendingPayments, events, segments,
    posts, media, messages, ambassadors, partners, pendingComments,
    viewsWeek, topPages, recentLog, weekViews,
  ] = await Promise.all([
    db.user.count(),
    db.registration.count(),
    db.registration.count({ where: { paymentStatus: "paid" } }),
    db.registration.count({ where: { paymentStatus: "pending" } }),
    db.payment.count({ where: { status: "pending" } }).catch(() => 0),
    db.event.count(),
    db.segment.count(),
    db.blogPost.count(),
    db.mediaItem.count(),
    db.message.count({ where: { read: false } }),
    db.ambassador.count({ where: { status: "pending" } }),
    db.partner.count({ where: { status: "pending" } }),
    db.comment.count({ where: { status: "pending" } }),
    db.pageView.count({ where: { createdAt: { gte: weekAgo } } }),
    db.pageView.groupBy({
      by: ["path"],
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
      take: 5,
    }),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.pageView.findMany({
      where: { createdAt: { gte: weekAgo } },
      select: { createdAt: true },
    }),
  ]);

  const stats: [string, number, string, boolean][] = [
    ["Users", users, "/admin/users", true],
    ["Registrations", registrations, "/admin/participants", on("events")],
    ["Paid", paid, "/admin/participants?status=paid", on("events")],
    ["Payment pending", pending + pendingPayments, "/admin/participants?status=pending", on("payments")],
    ["Events", events, "/admin/events", on("events")],
    ["Segments", segments, "/admin/segments", on("events")],
    ["Blog posts", posts, "/admin/blog", on("blog")],
    ["Media files", media, "/admin/media", true],
    ["Pending comments", pendingComments, "/admin/comments", on("comments")],
    ["Unread messages", messages, "/admin/messages", on("contact")],
    ["Ambassador applications", ambassadors, "/admin/ambassadors", on("ambassadors")],
    ["Partner applications", partners, "/admin/partners", on("partners")],
    ["Page views (7 days)", viewsWeek, "/admin", on("analytics")],
  ];

  // Mini chart: page views per day for the last 7 days.
  const days: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - i);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    days.push({
      label: day.toLocaleDateString(undefined, { weekday: "short" }),
      count: weekViews.filter((v) => v.createdAt >= day && v.createdAt < next).length,
    });
  }
  const maxViews = Math.max(1, ...days.map((d) => d.count));
  const modulesOn = FEATURES.filter((f) => isFeatureOn(settings, f.key)).length;
  const emailConfigured = Boolean(settings.smtpHost && settings.smtpHost !== "console");
  const storageConfigured = Boolean(
    settings.cloudinaryName && settings.cloudinaryKey && settings.cloudinarySecret
  );

  return (
    <div>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <VersionNotice />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats
          .filter(([, , , visible]) => visible)
          .map(([label, value, href]) => (
            <Link key={label} href={href} className="card p-5">
              <p className="text-3xl font-bold">{value}</p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>{label}</p>
            </Link>
          ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {on("blog") && (
          <Link href="/admin/editor/blogPost/new" className="btn">
            New post
          </Link>
        )}
        {on("pages") && (
          <Link href="/admin/editor/page/new" className="btn-outline">
            New page
          </Link>
        )}
        <Link href="/admin/media" className="btn-outline">
          Media library
        </Link>
        <Link href="/admin/customizer" className="btn-outline">
          Customizer
        </Link>
        <Link href="/admin/modules" className="btn-outline">
          Modules
        </Link>
        <Link href="/admin/themes" className="btn-outline">
          Themes
        </Link>
        <Link href="/admin/health" className="btn-outline">
          Site health
        </Link>
        <Link href="/admin/import-export" className="btn-outline">
          Import / Export
        </Link>
        {session?.role === "admin" && (
          <Link href="/admin/roles" className="btn-outline">
            Roles
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {on("blog") && <QuickDraft />}

        <div className="card p-5">
          <h2 className="font-bold">Site health summary</h2>
          <ul className="mt-2 space-y-1 text-sm">
            <li>Version {APP_VERSION} · theme {settings.theme}</li>
            <li>
              Modules: {modulesOn} active of {FEATURES.length}
            </li>
            <li>
              Email: {emailConfigured ? "SMTP configured" : "not configured (console only)"}
            </li>
            <li>
              Storage: {storageConfigured ? "Cloudinary" : "local folder (set up Cloudinary for production)"}
            </li>
            <li>
              Public API: {settings.apiEnabled ? "enabled" : "disabled"}
              {settings.apiKey ? ", key required" : ""}
            </li>
            {on("comments") && <li>Comments waiting for moderation: {pendingComments}</li>}
          </ul>
          <Link href="/admin/health" className="btn-outline mt-3">
            Full health check
          </Link>
        </div>

        {on("analytics") && (
          <div className="card p-5">
            <h2 className="font-bold">Page views, last 7 days</h2>
            <div className="mt-4 flex h-32 items-end gap-2">
              {days.map((day, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-semibold">{day.count}</span>
                  <div
                    className="w-full rounded-t"
                    style={{
                      height: `${Math.max(4, (day.count / maxViews) * 90)}px`,
                      background: "var(--color-primary)",
                    }}
                  />
                  <span className="text-xs" style={{ color: "var(--color-muted)" }}>
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
            {topPages.length > 0 && (
              <>
                <h3 className="mt-4 font-bold">Popular pages</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {topPages.map((page) => (
                    <li key={page.path} className="flex justify-between">
                      <span>{page.path}</span>
                      <b>{page._count.path}</b>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        <div className="card p-5">
          <h2 className="font-bold">Recent activity</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {recentLog.map((log) => (
              <li key={log.id}>
                <b>{log.actorName}</b> {log.action} {log.detail}
                <span style={{ color: "var(--color-muted)" }}>
                  {" "}· {log.createdAt.toLocaleString()}
                </span>
              </li>
            ))}
            {recentLog.length === 0 && <li>No activity yet.</li>}
          </ul>
        </div>
      </div>

      {session?.role === "admin" && (
        <div className="card mt-8 p-5">
          <h2 className="font-bold">Backup and version</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
            Download a full backup of all club data (passwords and secrets removed),
            or export content only for moving to another site.
            Current version {APP_VERSION}.{" "}
            <a href={UPDATE_GUIDE_URL} target="_blank" rel="noreferrer" className="underline">
              Update guide
            </a>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="/api/admin/backup" className="btn">Download full backup</a>
            <a href="/api/admin/import-export/export" className="btn-outline">
              Export content JSON
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
