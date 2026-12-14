"use client";

import { useState } from "react";

/** Comment submission form used by the Comments server component. */
export default function CommentForm({
  targetType,
  targetId,
  loggedInName,
}: {
  targetType: string;
  targetId: string;
  loggedInName?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, targetId, name, email, body }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setBody("");
      setMessage(
        data.status === "approved"
          ? "Comment published. Refresh to see it."
          : "Thanks. Your comment is waiting for moderation."
      );
    } else {
      setMessage(data.error || "Could not post the comment.");
    }
  }

  return (
    <form onSubmit={submit} className="card mt-5 space-y-3 p-5">
      <h3 className="font-bold">Leave a comment</h3>
      {loggedInName ? (
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          Commenting as {loggedInName}.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Name</label>
            <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Email (not shown)</label>
            <input
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
      )}
      <div>
        <label className="label">Comment</label>
        <textarea
          className="input"
          rows={4}
          required
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>
      {message && <p className="text-sm font-medium">{message}</p>}
      <button className="btn" disabled={busy}>
        {busy ? "Posting..." : "Post comment"}
      </button>
      <p className="text-xs" style={{ color: "var(--color-muted)" }}>
        Comments appear after a moderator approves them.
      </p>
    </form>
  );
}
