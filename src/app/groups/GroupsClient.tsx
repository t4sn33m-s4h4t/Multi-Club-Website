"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
async function call(payload: Record<string, string>) {
  const res = await fetch("/api/groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}
export function CreateGroupForm() {
  const router = useRouter(); const [name, setName] = useState(""); const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState("private"); const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { ok, data } = await call({ action: "create", name, description, privacy });
    if (!ok) { setError(data.error || "Failed."); return; }
    router.push(`/groups/${data.group.id}`); router.refresh();
  }
  return (
    <form onSubmit={submit} className="card mt-6 space-y-2 p-5">
      <h3 className="font-bold">Create a group</h3>
      <input className="input" required maxLength={120} placeholder="Group name" value={name} onChange={(e) => setName(e.target.value)} />
      <textarea className="input" rows={2} placeholder="What is this group for?" value={description} onChange={(e) => setDescription(e.target.value)} />
      <select className="input" value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
        <option value="private">Private (owner approves join requests)</option>
        <option value="public">Public (any member can join)</option>
      </select>
      <button className="btn px-4 py-2 text-sm">Create group</button>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
export function GroupActionButton({ groupId, action, userId, label }: { groupId: string; action: string; userId?: string; label: string }) {
  const router = useRouter(); const [error, setError] = useState("");
  return (
    <span>
      <button className="btn-outline px-3 py-1.5 text-sm" onClick={async () => {
        const { ok, data } = await call({ action, groupId, ...(userId ? { userId } : {}) });
        if (!ok) setError(data.error || "Failed."); else router.refresh();
      }}>{label}</button>
      {error && <span className="ml-2 text-sm text-red-600">{error}</span>}
    </span>
  );
}
