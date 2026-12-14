"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export interface PollQuestion { key: string; label: string; type?: string; options?: string[]; required?: boolean }
export function VoteForm({ pollId, options }: { pollId: string; options: { id: string; label: string }[] }) {
  const router = useRouter(); const [optionId, setOptionId] = useState(""); const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/polls/vote", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollId, optionId }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Failed."); return; }
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2">
      {options.map((o) => (
        <label key={o.id} className="card flex cursor-pointer items-center gap-2 p-3">
          <input type="radio" name="option" required checked={optionId === o.id} onChange={() => setOptionId(o.id)} /> {o.label}
        </label>
      ))}
      <button className="btn px-4 py-2 text-sm">Submit vote</button>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
export function SurveyForm({ pollId, questions }: { pollId: string; questions: PollQuestion[] }) {
  const router = useRouter(); const [answers, setAnswers] = useState<Record<string, string>>({}); const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/polls/vote", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollId, answers }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Failed."); return; }
    router.refresh();
  }
  const set = (k: string, v: string) => setAnswers((a) => ({ ...a, [k]: v }));
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      {questions.map((q) => (
        <div key={q.key}>
          <label className="label">{q.label}{q.required ? " *" : ""}</label>
          {q.type === "textarea" ? <textarea className="input" rows={3} required={q.required} onChange={(e) => set(q.key, e.target.value)} />
            : q.type === "select" || q.type === "radio" ? (
              <select className="input" required={q.required} defaultValue="" onChange={(e) => set(q.key, e.target.value)}>
                <option value="">Choose...</option>
                {(q.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>)
            : q.type === "rating" ? (
              <select className="input" required={q.required} defaultValue="" onChange={(e) => set(q.key, e.target.value)}>
                <option value="">Choose...</option>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n} / 5</option>)}
              </select>)
            : <input className="input" required={q.required} onChange={(e) => set(q.key, e.target.value)} />}
        </div>
      ))}
      <button className="btn px-4 py-2 text-sm">Submit response</button>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
