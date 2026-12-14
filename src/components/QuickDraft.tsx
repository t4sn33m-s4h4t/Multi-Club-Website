"use client";

import { useState } from "react";

/** Dashboard quick draft: title + body becomes a draft blog post. */
export default function QuickDraft() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/editor/blogPost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, status: "draft" }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setTitle("");
      setBody("");
      setMessage(`Draft saved. Open it in the editor: /admin/editor/blogPost/${data.item?.id}`);
    } else {
      setMessage(data.error || "Could not save the draft.");
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <h2 className="font-bold">Quick draft</h2>
      <input
        className="input"
        placeholder="Post title"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        className="input"
        rows={4}
        placeholder="Write a few lines now, finish it later in the editor."
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      {message && <p className="text-sm font-medium">{message}</p>}
      <button className="btn" disabled={busy}>
        {busy ? "Saving..." : "Save draft"}
      </button>
    </form>
  );
}
