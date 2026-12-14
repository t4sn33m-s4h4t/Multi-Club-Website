"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
interface Note { id: string; authorName: string; body: string; createdAt: string }
interface Contact { id: string; name: string; email: string; phone: string; organization: string; tags: string; source: string; notes: Note[] }
export default function CrmContactPage() {
  const { id } = useParams<{ id: string }>();
  const [contact, setContact] = useState<Contact | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const res = await fetch(`/api/crm/${id}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok) setContact(data.contact);
    else setMessage(data.error || "Failed to load contact.");
  }, [id]);
  useEffect(() => { load(); }, [load]);
  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/crm/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contactId: id, body: note }) });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Note added." : data.error || "Failed.");
    if (res.ok) { setNote(""); load(); }
  }
  if (!contact) return <p>{message || "Loading..."}</p>;
  let tags: string[] = [];
  try { tags = JSON.parse(contact.tags); } catch { tags = []; }
  return (
    <div>
      <Link href="/admin/crm" className="text-sm underline">Back to contacts</Link>
      <h1 className="mt-2 text-2xl font-bold">{contact.name}</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        {contact.email}{contact.phone ? ` · ${contact.phone}` : ""}{contact.organization ? ` · ${contact.organization}` : ""} · source: {contact.source}
      </p>
      <p className="mt-1 text-sm">Tags: {tags.join(", ") || "none"}</p>
      <h2 className="mt-8 text-xl font-bold">Notes timeline</h2>
      <form className="card mt-3 space-y-3 p-5" onSubmit={addNote}>
        <textarea className="input" rows={3} required placeholder="Add a note about this contact" value={note} onChange={(e) => setNote(e.target.value)} />
        {message && <p className="font-medium">{message}</p>}
        <button className="btn">Add note</button>
      </form>
      <div className="mt-4 space-y-2">
        {contact.notes.map((n) => (
          <div key={n.id} className="card p-4">
            <p>{n.body}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>{n.authorName || "Admin"} · {new Date(n.createdAt).toLocaleString()}</p>
          </div>
        ))}
        {contact.notes.length === 0 && <p>No notes yet.</p>}
      </div>
    </div>
  );
}
