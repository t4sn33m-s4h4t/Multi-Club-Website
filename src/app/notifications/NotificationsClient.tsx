"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
export interface NoticeItem { id: string; title: string; body: string; href: string; read: boolean; createdAt: string }
export default function NotificationsClient({ items }: { items: NoticeItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function mark(id?: string) {
    setBusy(true);
    await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : {}) });
    setBusy(false); router.refresh();
  }
  const unread = items.filter((i) => !i.read).length;
  return (
    <div>
      {unread > 0 && <button className="btn-outline mt-4 px-3 py-1.5 text-sm" disabled={busy} onClick={() => mark()}>Mark all read ({unread})</button>}
      <div className="mt-4 space-y-3">
        {items.map((n) => (
          <div key={n.id} className="card p-4" style={n.read ? undefined : { borderColor: "var(--color-primary)" }}>
            <p className="font-bold">{n.href ? <Link href={n.href} className="hover:underline">{n.title}</Link> : n.title}
              {!n.read && <span className="ml-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>New</span>}</p>
            {n.body && <p className="mt-1 text-sm">{n.body}</p>}
            <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>{new Date(n.createdAt).toLocaleString()}</p>
            {!n.read && <button className="btn-outline mt-2 px-3 py-1 text-sm" disabled={busy} onClick={() => mark(n.id)}>Mark read</button>}
          </div>
        ))}
        {items.length === 0 && <p>No notifications yet.</p>}
      </div>
    </div>
  );
}
