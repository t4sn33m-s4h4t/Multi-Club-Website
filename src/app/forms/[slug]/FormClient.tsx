"use client";
import { useState } from "react";
export interface FormField { key: string; label: string; type?: string; required?: boolean; options?: string[] }
export default function FormClient({ slug, fields }: { slug: string; fields: FormField[] }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const set = (k: string, v: string) => setAnswers((a) => ({ ...a, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/forms/submit", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, answers }) });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Thank you. Your response has been submitted." : data.error || "Failed to submit.");
    if (res.ok) setAnswers({});
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      {fields.map((f) => (
        <div key={f.key}>
          <label className="label">{f.label}{f.required ? " *" : ""}</label>
          {f.type === "textarea" ? <textarea className="input" rows={4} required={f.required} value={answers[f.key] || ""} onChange={(e) => set(f.key, e.target.value)} />
            : f.type === "select" || f.type === "radio" ? (
              <select className="input" required={f.required} value={answers[f.key] || ""} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">Choose...</option>
                {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>)
            : f.type === "checkbox" ? (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={answers[f.key] === "yes"} onChange={(e) => set(f.key, e.target.checked ? "yes" : "")} /> Yes
              </label>)
            : <input className="input" required={f.required}
                type={["email", "tel", "number", "date", "url"].includes(f.type || "") ? f.type : "text"}
                value={answers[f.key] || ""} onChange={(e) => set(f.key, e.target.value)} />}
        </div>
      ))}
      <button className="btn px-4 py-2 text-sm">Submit</button>
      {message && <p className="text-sm font-medium">{message}</p>}
    </form>
  );
}
