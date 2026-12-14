"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
interface Contact { id: string; name: string; email: string; phone: string; organization: string; tags: string; source: string; _count: { notes: number } }
function tagsOf(c: Contact): string[] { try { return JSON.parse(c.tags); } catch { return []; } }
export default function CrmClient() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", organization: "", tags: "" });
  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (tag) params.set("tag", tag);
    const res = await fetch(`/api/crm?${params}`);
    const data = await res.json().catch(() => ({}));
    setContacts(data.contacts ?? []);
    setTags(data.tags ?? []);
    if (!res.ok) setMessage(data.error || "Failed to load contacts.");
  }, [q, tag]);
  useEffect(() => { load(); }, [load]);
  async function importAll() {
    const res = await fetch("/api/crm/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? `Imported ${data.imported} new contact(s), skipped ${data.skipped} duplicate(s).` : data.error || "Import failed.");
    load();
  }
  async function addContact(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/crm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Contact added." : data.error || "Failed.");
    if (res.ok) { setForm({ name: "", email: "", phone: "", organization: "", tags: "" }); load(); }
  }
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Contact CRM</h1>
        <div className="flex gap-2">
          <button className="btn-outline px-3 py-1 text-sm" onClick={importAll}>Import from participants / ambassadors / partners / messages</button>
          <a className="btn-outline px-3 py-1 text-sm" href="/api/crm/export">Export CSV</a>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Search name, email, phone, organization" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input max-w-[200px]" value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">All tags</option>
          {tags.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {message && <p className="mt-3 font-medium">{message}</p>}
      <div className="mt-4 space-y-2">
        {contacts.map((c) => (
          <Link key={c.id} href={`/admin/crm/${c.id}`} className="card block p-4">
            <p className="font-bold">{c.name} <span className="text-sm font-normal" style={{ color: "var(--color-muted)" }}>{c.email}{c.phone ? ` · ${c.phone}` : ""}{c.organization ? ` · ${c.organization}` : ""}</span></p>
            <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{tagsOf(c).join(", ") || "no tags"} · source: {c.source} · {c._count.notes} note(s)</p>
          </Link>
        ))}
        {contacts.length === 0 && <p>No contacts yet. Import or add one below.</p>}
      </div>
      <h2 className="mt-8 text-xl font-bold">Add contact</h2>
      <form className="card mt-3 grid gap-3 p-5 sm:grid-cols-2" onSubmit={addContact}>
        <input className="input" required placeholder="Name *" value={form.name} onChange={(e) => set("name", e.target.value)} />
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        <input className="input" placeholder="Phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        <input className="input" placeholder="Organization" value={form.organization} onChange={(e) => set("organization", e.target.value)} />
        <input className="input" placeholder="Tags, comma separated" value={form.tags} onChange={(e) => set("tags", e.target.value)} />
        <button className="btn">Add contact</button>
      </form>
    </div>
  );
}
