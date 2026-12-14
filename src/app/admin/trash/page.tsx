"use client";

import { useCallback, useEffect, useState } from "react";

interface TrashItem {
  id: string;
  resource: string;
  label: string;
  deletedBy: string;
  createdAt: string;
}

export default function TrashPage() {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/trash");
    const data = await res.json().catch(() => ({ items: [] }));
    setItems(data.items ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function act(trashId: string, action: string) {
    if (action === "purge" && !confirm("Permanently delete this item?")) return;
    const res = await fetch("/api/admin/trash", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trashId, action }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Done." : data.error || "Failed.");
    load();
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Trash</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Deleted items stay here until restored or permanently deleted.
      </p>
      {message && <p className="mt-3 font-medium">{message}</p>}
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
              <th className="p-3">Item</th><th className="p-3">Type</th>
              <th className="p-3">Deleted by</th><th className="p-3">When</th><th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b last:border-0" style={{ borderColor: "var(--color-line)" }}>
                <td className="p-3 font-medium">{item.label}</td>
                <td className="p-3">{item.resource}</td>
                <td className="p-3">{item.deletedBy}</td>
                <td className="p-3">{new Date(item.createdAt).toLocaleString()}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <button className="btn px-3 py-1 text-xs" onClick={() => act(item.id, "restore")}>Restore</button>
                    <button className="px-3 py-1 text-xs font-semibold text-red-600" onClick={() => act(item.id, "purge")}>Delete forever</button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td className="p-3" colSpan={5}>Trash is empty.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
