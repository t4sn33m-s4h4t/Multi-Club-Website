"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
async function call(payload: Record<string, string>) {
  const res = await fetch("/api/forum", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}
export function NewThreadForm({ categoryId }: { categoryId: string }) {
  const router = useRouter(); const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { ok, data } = await call({ action: "thread", categoryId, title, body });
    if (!ok) { setError(data.error || "Failed."); return; }
    router.push(`/forum/thread/${data.thread.id}`); router.refresh();
  }
  return (
    <form onSubmit={submit} className="card mt-6 space-y-2 p-5">
      <h3 className="font-bold">Start a thread</h3>
      <input className="input" required maxLength={200} placeholder="Thread title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="input" required rows={4} placeholder="Your message" value={body} onChange={(e) => setBody(e.target.value)} />
      <button className="btn px-4 py-2 text-sm">Post thread</button>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
export function ReplyForm({ threadId }: { threadId: string }) {
  const router = useRouter(); const [body, setBody] = useState(""); const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { ok, data } = await call({ action: "post", threadId, body });
    if (!ok) { setError(data.error || "Failed."); return; }
    setBody(""); router.refresh();
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-2">
      <textarea className="input" required rows={3} placeholder="Write a reply..." value={body} onChange={(e) => setBody(e.target.value)} />
      <button className="btn px-4 py-2 text-sm">Reply</button>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
export function ModerationBar({ threadId, pinned, locked, categoryId }: { threadId: string; pinned: boolean; locked: boolean; categoryId: string }) {
  const router = useRouter();
  async function act(action: string) {
    const { ok } = await call({ action, threadId });
    if (ok && action === "deleteThread") router.push(`/forum/${categoryId}`);
    router.refresh();
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button className="btn-outline px-3 py-1 text-sm" onClick={() => act("pin")}>{pinned ? "Unpin" : "Pin"}</button>
      <button className="btn-outline px-3 py-1 text-sm" onClick={() => act("lock")}>{locked ? "Unlock" : "Lock"}</button>
      <button className="btn-outline px-3 py-1 text-sm" onClick={() => { if (confirm("Delete this thread?")) act("deleteThread"); }}>Delete thread</button>
    </div>
  );
}
export function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  return <button className="text-xs underline" style={{ color: "var(--color-muted)" }}
    onClick={async () => { if (confirm("Delete this post?")) { await call({ action: "deletePost", postId }); router.refresh(); } }}>Delete</button>;
}
