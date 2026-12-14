"use client";

import { useCallback, useEffect, useState } from "react";
import type { ResourceDef } from "@/lib/resources";

type Item = Record<string, unknown> & { id: string };

export default function ResourceManager({ resource }: { resource: ResourceDef }) {
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/${resource.slug}`);
    const data = await res.json().catch(() => ({ items: [] }));
    setItems(data.items ?? []);
  }, [resource.slug]);

  useEffect(() => {
    load();
  }, [load]);

  function startEdit(item: Item) {
    const next: Record<string, unknown> = {};
    for (const field of resource.fields) {
      const value = item[field.name];
      if (field.type === "datetime" && value)
        next[field.name] = new Date(String(value)).toISOString().slice(0, 16);
      else next[field.name] = value ?? (field.type === "checkbox" ? false : "");
    }
    setForm(next);
    setEditingId(item.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setForm({});
    setEditingId(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const res = await fetch(
      editingId ? `/api/admin/${resource.slug}/${editingId}` : `/api/admin/${resource.slug}`,
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      }
    );
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error || "Save failed.");
      return;
    }
    setMessage(editingId ? "Updated." : "Created.");
    reset();
    load();
  }

  async function remove(item: Item) {
    if (!confirm(`Delete "${String(item[resource.titleField] ?? item.id)}"? It goes to trash and can be restored.`))
      return;
    const res = await fetch(`/api/admin/${resource.slug}/${item.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Moved to trash." : data.error || "Delete failed.");
    load();
  }

  async function uploadImage(fieldName: string, file: File) {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setForm((f) => ({ ...f, [fieldName]: data.url }));
    else setMessage(data.error || "Upload failed.");
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">{resource.label}</h1>

      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <h2 className="font-bold">{editingId ? "Edit item" : "Add new"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {resource.fields.map((field) => (
            <div key={field.name} className={field.type === "textarea" || field.type === "json" ? "sm:col-span-2" : ""}>
              <label className="label">{field.label}</label>
              {field.type === "textarea" || field.type === "json" ? (
                <textarea
                  className="input"
                  rows={field.type === "json" ? 3 : 5}
                  placeholder={field.placeholder}
                  value={String(form[field.name] ?? "")}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                />
              ) : field.type === "checkbox" ? (
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={Boolean(form[field.name])}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.checked })}
                />
              ) : field.type === "select" ? (
                <select
                  className="input"
                  value={String(form[field.name] ?? field.options?.[0] ?? "")}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                >
                  {field.options?.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : field.type === "image" ? (
                <div className="space-y-2">
                  <input
                    className="input"
                    placeholder="Image URL or upload below"
                    value={String(form[field.name] ?? "")}
                    onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImage(field.name, file);
                    }}
                  />
                  {Boolean(form[field.name]) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={String(form[field.name])} alt="" className="h-20 rounded object-cover" />
                  )}
                </div>
              ) : (
                <input
                  className="input"
                  type={field.type === "number" ? "number" : field.type === "datetime" ? "datetime-local" : "text"}
                  placeholder={field.placeholder}
                  value={String(form[field.name] ?? "")}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                />
              )}
            </div>
          ))}
        </div>
        {message && <p className="font-medium">{message}</p>}
        <div className="flex gap-2">
          <button className="btn" disabled={busy}>
            {busy ? "Saving..." : editingId ? "Save changes" : "Create"}
          </button>
          {editingId && (
            <button type="button" className="btn-outline" onClick={reset}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
              <th className="p-3">{resource.label}</th>
              <th className="p-3">ID</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b last:border-0" style={{ borderColor: "var(--color-line)" }}>
                <td className="p-3 font-medium">{String(item[resource.titleField] ?? "-")}</td>
                <td className="p-3 font-mono text-xs">{item.id}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <button className="btn-outline px-3 py-1 text-xs" onClick={() => startEdit(item)}>
                      Edit
                    </button>
                    <button className="px-3 py-1 text-xs font-semibold text-red-600" onClick={() => remove(item)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td className="p-3" colSpan={3}>Nothing here yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
