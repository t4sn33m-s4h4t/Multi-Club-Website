"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface MyRegistration { id: string; teamName: string; segmentTitle: string; eventTitle: string; submissionDeadline: string | null }
interface MySubmission { id: string; title: string; fileUrl: string; linkUrl: string; createdAt: string }

export default function SubmissionForm({ loggedIn }: { loggedIn: boolean }) {
  const [registrations, setRegistrations] = useState<MyRegistration[]>([]);
  const [submissions, setSubmissions] = useState<MySubmission[]>([]);
  const [registrationId, setRegistrationId] = useState("");
  const [title, setTitle] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    if (!loggedIn) return;
    const res = await fetch("/api/submissions");
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setRegistrations(data.registrations ?? []);
      setSubmissions(data.submissions ?? []);
      if (data.registrations?.[0]) setRegistrationId(data.registrations[0].id);
    }
  }, [loggedIn]);
  useEffect(() => { load(); }, [load]);

  async function uploadImage(file: File) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) { setFileUrl(data.url); setMessage("Image uploaded."); }
    else setMessage(data.error || "Upload is not available for your account. Paste a file URL instead.");
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMessage("");
    const res = await fetch("/api/submissions", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId, title, fileUrl, linkUrl, note }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Submission received. Good luck!" : data.error || "Submission failed.");
    if (res.ok) { setTitle(""); setFileUrl(""); setLinkUrl(""); setNote(""); load(); }
  }
  if (!loggedIn) return (
    <div className="card mt-6 p-5">
      <p className="font-medium">Login and register for a segment first, then submit your work here.</p>
      <div className="mt-3 flex gap-2"><Link href="/login" className="btn">Login</Link>
      <Link href="/events" className="btn-outline">Browse events</Link></div>
    </div>
  );
  return (
    <div>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-5">
        <h2 className="font-bold">Submit your work</h2>
        <div><label className="label">Your registration</label>
          <select className="input" required value={registrationId} onChange={(e) => setRegistrationId(e.target.value)}>
            <option value="">Select registration</option>
            {registrations.map((r) => (
              <option key={r.id} value={r.id}>
                {r.eventTitle} · {r.segmentTitle}{r.teamName ? ` · ${r.teamName}` : ""}
                {r.submissionDeadline ? ` (until ${new Date(r.submissionDeadline).toLocaleDateString()})` : ""}
              </option>
            ))}
          </select>
          {registrations.length === 0 && <p className="mt-1 text-sm">You have no registration in a segment that accepts submissions yet.</p>}
        </div>
        <div><label className="label">Title *</label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label className="label">Upload an image (if enabled for your account)</label>
          <input className="input" type="file" accept="image/*"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); }} /></div>
        <div><label className="label">File URL</label>
          <input className="input" placeholder="https://..." value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} /></div>
        <div><label className="label">Link (video, drive, portfolio...)</label>
          <input className="input" placeholder="https://..." value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} /></div>
        <div><label className="label">Note for judges</label>
          <textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        {message && <p className="font-medium">{message}</p>}
        <button className="btn" disabled={!registrationId}>Submit</button>
      </form>
      {submissions.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Your submissions</h2>
          <div className="mt-3 space-y-2">
            {submissions.map((s) => (
              <div key={s.id} className="card flex flex-wrap justify-between gap-2 p-4">
                <p className="font-semibold">{s.title}</p>
                <p className="flex gap-3 text-sm">
                  <span style={{ color: "var(--color-muted)" }}>{new Date(s.createdAt).toLocaleString()}</span>
                  {s.fileUrl && <a className="font-semibold underline" href={s.fileUrl} target="_blank" rel="noreferrer">File</a>}
                  {s.linkUrl && <a className="font-semibold underline" href={s.linkUrl} target="_blank" rel="noreferrer">Link</a>}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
