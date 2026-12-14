"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * Slim toolbar shown to logged-in staff on the public site.
 * Coordinator mounts it in the layout, e.g.
 *   <AdminBar clubName={settings.clubName} user={session} />
 * Renders nothing when `user` is null or a plain participant.
 */
export default function AdminBar({
  clubName,
  user,
}: {
  clubName: string;
  user: { name: string; role: string } | null;
}) {
  const [busy, setBusy] = useState(false);
  if (!user || user.role === "participant") return null;

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    window.location.href = "/login";
  }

  const links: [string, string][] = [
    ["/admin", "Dashboard"],
    ["/admin/customizer", "Customizer"],
    ["/admin/editor/blogPost/new", "New Post"],
    ["/admin/editor/page/new", "New Page"],
    ["/admin/media", "Media"],
    ["/admin/modules", "Modules"],
  ];

  return (
    <div
      className="no-print flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm text-white"
      style={{ background: "#111827" }}
    >
      <Link href="/admin" className="font-bold">
        {clubName}
      </Link>
      {links.map(([href, label]) => (
        <Link key={href} href={href} className="opacity-90 hover:opacity-100 hover:underline">
          {label}
        </Link>
      ))}
      <span className="flex-1" />
      <span className="opacity-80">
        {user.name} ({user.role})
      </span>
      <button type="button" onClick={logout} disabled={busy} className="font-semibold hover:underline">
        {busy ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}
