"use client";
import { useCallback, useEffect, useState } from "react";

interface Update { id: string; eventId: string; title: string; body: string; createdBy: string; createdAt: string }

export default function LiveFeed({ initial, canPost }: { initial: Update[]; canPost: boolean }) {
  const [updates, setUpdates] = useState<Update[]>(initial);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const res = await fetch("/api/live", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setUpdates(data.updates ?? []);
  }, []);
  useEffect(() => {
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);
  async function post(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/live", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Update posted." : data.error || "Failed.");
    if (res.ok) { setTitle(""); setBody(""); load(); }
  }
  return (
    <div>
      {canPost && (
        <form onSubmit={post} className="card mt-6 space-y-3 p-5">
          <h2 className="font-bold">Post a live update</h2>
          <input className="input" placeholder="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="input" placeholder="Details (optional)" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="btn">Post update</button>
          {message && <p className="font-medium">{message}</p>}
        </form>
      )}
      <div className="mt-6 space-y-3">
        {updates.map((u) => (
          <article key={u.id} className="card p-5">
            <p className="text-sm font-medium" style={{ color: "var(--color-muted)" }}>
              {new Date(u.createdAt).toLocaleString()}{u.createdBy ? ` · ${u.createdBy}` : ""}
            </p>
            <h2 className="mt-1 font-bold">{u.title}</h2>
            {u.body && <p className="mt-1 whitespace-pre-line">{u.body}</p>}
          </article>
        ))}
        {updates.length === 0 && <p>No live updates yet. This page refreshes automatically.</p>}
      </div>
    </div>
  );
}
