"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreatePageForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/fundraising", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: fd.get("titleEn"),
        description: fd.get("description"),
        goalAmount: Number(fd.get("goalAmount") || 0),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok && data.slug) router.push(`/fundraise/${data.slug}`);
    else setMsg(data.error || "Something went wrong.");
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-3 p-5">
      <h2 className="font-bold">Start your own page</h2>
      <input name="titleEn" required placeholder="Page title" className="input w-full" />
      <textarea name="description" placeholder="Why are you raising money?" className="input w-full" rows={3} />
      <input name="goalAmount" type="number" min={0} placeholder="Goal amount" className="input w-full" />
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "Creating..." : "Create page"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </form>
  );
}
