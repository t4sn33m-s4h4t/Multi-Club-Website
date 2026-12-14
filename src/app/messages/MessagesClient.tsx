"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
export interface ChatMessage { id: string; senderId: string; body: string; createdAt: string }
export function Composer({ receiverId, receiverName }: { receiverId: string; receiverName: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiverId, body }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Failed to send."); return; }
    setBody(""); setError(""); router.refresh();
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2">
      <textarea className="input" rows={3} required maxLength={4000} value={body}
        onChange={(e) => setBody(e.target.value)} placeholder={`Message ${receiverName}...`} />
      <button className="btn px-4 py-2 text-sm">Send</button>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
export function Thread({ messages, meId }: { messages: ChatMessage[]; meId: string }) {
  if (messages.length === 0) return <p className="mt-4">No messages yet. Say hello below.</p>;
  return (
    <div className="mt-4 space-y-2">
      {messages.map((m) => (
        <div key={m.id} className={m.senderId === meId ? "flex justify-end" : "flex"}>
          <div className="card max-w-[80%] p-3" style={m.senderId === meId ? { borderColor: "var(--color-primary)" } : undefined}>
            <p className="whitespace-pre-wrap text-sm">{m.body}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>{new Date(m.createdAt).toLocaleString()}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
export function BackToInbox() {
  return <Link href="/messages" className="btn-outline px-3 py-1.5 text-sm">Back to inbox</Link>;
}
