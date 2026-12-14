"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
interface SegmentOption { id: string; label: string }
interface Campaign { id: string; subject: string; audience: string; status: string; recipientCount: number; scheduledAt: string | null; sentAt: string | null; createdAt: string }
export default function CampaignsClient({ segments, campaigns }: { segments: SegmentOption[]; campaigns: Campaign[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ subject: "", body: "", audience: "all", scheduledAt: "" });
  const [count, setCount] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  useEffect(() => {
    fetch(`/api/campaigns/preview?audience=${encodeURIComponent(form.audience)}`)
      .then((r) => r.json()).then((d) => setCount(typeof d.count === "number" ? d.count : null)).catch(() => setCount(null));
  }, [form.audience]);
  async function post(url: string, payload?: object) {
    setBusy(true); setMessage("");
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload ?? {}) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMessage(res.ok ? (data.scheduled ? "Campaign scheduled." : data.sent !== undefined ? `Ran due campaigns: ${data.sent}.` : `Sent to ${data.recipients ?? 0} recipient(s).`) : data.error || "Failed.");
    if (res.ok) router.refresh();
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Email Campaigns</h1>
        <button className="btn-outline px-3 py-1 text-sm" disabled={busy} onClick={() => post("/api/campaigns/run-due")}>Run due scheduled</button>
      </div>
      <form className="card mt-4 space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); post("/api/campaigns/send", { subject: form.subject, body: form.body, audience: form.audience, scheduledAt: form.scheduledAt || undefined }); }}>
        <div><label className="label">Subject *</label><input className="input" required value={form.subject} onChange={(e) => set("subject", e.target.value)} /></div>
        <div><label className="label">Message (use {"{{name}}"} for the recipient name)</label><textarea className="input" rows={8} value={form.body} onChange={(e) => set("body", e.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Audience</label>
            <select className="input" value={form.audience} onChange={(e) => set("audience", e.target.value)}>
              <option value="all">All users</option>
              <option value="participants">Participants (has a registration)</option>
              <option value="unpaid">Unpaid registrations</option>
              <option value="paid">Paid registrations</option>
              <option value="ambassadors">Approved ambassadors</option>
              <option value="winners">Winners (published results)</option>
              {["admin", "moderator", "booth", "judge", "participant"].map((r) => <option key={r} value={`role:${r}`}>Role: {r}</option>)}
              {segments.map((s) => <option key={s.id} value={`segment:${s.id}`}>Segment: {s.label}</option>)}
            </select>
            <p className="mt-1 text-sm">{count === null ? "Counting recipients..." : `${count} recipient(s)`}</p>
          </div>
          <div><label className="label">Schedule for (optional)</label><input className="input" type="datetime-local" value={form.scheduledAt} onChange={(e) => set("scheduledAt", e.target.value)} /></div>
        </div>
        {message && <p className="font-medium">{message}</p>}
        <button className="btn" disabled={busy}>{busy ? "Working..." : form.scheduledAt ? "Schedule campaign" : "Send now"}</button>
      </form>
      <h2 className="mt-8 text-xl font-bold">History</h2>
      <div className="mt-3 space-y-2">
        {campaigns.map((c) => (
          <div key={c.id} className="card flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
              <p className="font-bold">{c.subject}</p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                {c.audience} · {c.status}{c.status === "sent" ? ` · ${c.recipientCount} recipient(s) · ${c.sentAt ? new Date(c.sentAt).toLocaleString() : ""}` : c.scheduledAt ? ` · scheduled ${new Date(c.scheduledAt).toLocaleString()}` : ""}
              </p>
            </div>
            {c.status !== "sent" && <button className="btn-outline px-3 py-1 text-sm" disabled={busy} onClick={() => post("/api/campaigns/send", { campaignId: c.id })}>Send now</button>}
          </div>
        ))}
        {campaigns.length === 0 && <p>No campaigns yet.</p>}
      </div>
    </div>
  );
}
