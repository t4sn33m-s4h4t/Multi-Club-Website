"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BallotForm({ rounds, teams }:
  { rounds: { id: string; name: string }[]; teams: { id: string; name: string }[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ roundId: rounds[0]?.id ?? "", govTeamId: "", oppTeamId: "", winnerTeamId: "", govPoints: "", oppPoints: "", judgeName: "", note: "" });
  const [message, setMessage] = useState("");
  const set = (key: string, value: string) => setForm({ ...form, [key]: value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/debate/ballots", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, govPoints: Number(form.govPoints || 0), oppPoints: Number(form.oppPoints || 0) }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Ballot saved. Tab updated." : data.error || "Failed.");
    if (res.ok) router.refresh();
  }
  const teamOptions = (placeholder: string) => (<>
    <option value="">{placeholder}</option>
    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
  </>);
  return (
    <form onSubmit={submit} className="card mt-8 space-y-3 p-5">
      <h2 className="font-bold">Enter a ballot</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <select className="input" required value={form.roundId} onChange={(e) => set("roundId", e.target.value)}>
          <option value="">Round</option>
          {rounds.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <input className="input" placeholder="Judge name" value={form.judgeName} onChange={(e) => set("judgeName", e.target.value)} />
        <select className="input" required value={form.govTeamId} onChange={(e) => set("govTeamId", e.target.value)}>{teamOptions("Government team")}</select>
        <select className="input" required value={form.oppTeamId} onChange={(e) => set("oppTeamId", e.target.value)}>{teamOptions("Opposition team")}</select>
        <input className="input" type="number" step="0.5" min={0} placeholder="Government speaker points" value={form.govPoints} onChange={(e) => set("govPoints", e.target.value)} />
        <input className="input" type="number" step="0.5" min={0} placeholder="Opposition speaker points" value={form.oppPoints} onChange={(e) => set("oppPoints", e.target.value)} />
        <select className="input" value={form.winnerTeamId} onChange={(e) => set("winnerTeamId", e.target.value)}>{teamOptions("Winner (optional)")}</select>
        <input className="input" placeholder="Note" value={form.note} onChange={(e) => set("note", e.target.value)} />
      </div>
      {message && <p className="font-medium">{message}</p>}
      <button className="btn">Save ballot</button>
    </form>
  );
}
