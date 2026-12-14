"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface RegistrationInfo {
  id: string;
  eventTitle: string;
  segmentTitle: string;
  teamName: string;
  feeDue: number;
  paymentStatus: string;
  entryCode: string;
  enteredAt: string | null;
  certificateId: string | null;
  certificateCode: string | null;
  transactions: string[];
}

function PaymentForm({ registrationId }: { registrationId: string }) {
  const router = useRouter();
  const [transactionId, setTransactionId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId, transactionId, senderNumber }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? data.message : data.error || "Failed.");
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          className="input"
          required
          placeholder="Transaction ID"
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
        />
        <input
          className="input"
          placeholder="Sender number (optional)"
          value={senderNumber}
          onChange={(e) => setSenderNumber(e.target.value)}
        />
      </div>
      <button className="btn px-4 py-2 text-sm">Submit transaction ID</button>
      {message && <p className="text-sm font-medium">{message}</p>}
    </form>
  );
}

export interface ProfileSettings {
  bio: string; skills: string[]; interests: string[]; classCategory: string;
  showInDirectory: boolean; showEmail: boolean; showPhone: boolean; publicProfile: boolean;
}

function ProfileSettingsForm({ initial }: { initial: ProfileSettings }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...initial, skills: initial.skills.join(", "), interests: initial.interests.join(", ") });
  const [message, setMessage] = useState("");
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Profile settings saved." : data.error || "Failed.");
    if (res.ok) router.refresh();
  }
  const toggles: [keyof ProfileSettings, string][] = [
    ["showInDirectory", "Show me in the member directory"],
    ["showEmail", "Show my email in the directory and on my public profile"],
    ["showPhone", "Show my phone in the directory and on my public profile"],
    ["publicProfile", "Make my profile public (bio, skills, achievements, score)"],
  ];
  return (
    <form onSubmit={submit} className="card mt-6 space-y-3 p-5">
      <h3 className="font-bold">Directory and privacy settings</h3>
      <div><label className="label">Bio</label>
        <textarea className="input" rows={3} maxLength={1000} value={form.bio} onChange={(e) => set("bio", e.target.value)} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Skills (comma separated)</label>
          <input className="input" value={form.skills} onChange={(e) => set("skills", e.target.value)} placeholder="Web design, Photography" /></div>
        <div><label className="label">Interests (comma separated)</label>
          <input className="input" value={form.interests} onChange={(e) => set("interests", e.target.value)} /></div>
      </div>
      <div><label className="label">Class / category</label>
        <input className="input" value={form.classCategory} onChange={(e) => set("classCategory", e.target.value)} placeholder="e.g. Class 10, HSC 2027" /></div>
      {toggles.map(([key, label]) => (
        <label key={key} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={Boolean(form[key])} onChange={(e) => set(key, e.target.checked)} /> {label}
        </label>
      ))}
      <button className="btn px-4 py-2 text-sm">Save profile settings</button>
      {message && <p className="text-sm font-medium">{message}</p>}
    </form>
  );
}

export default function ProfileClient({
  registrations,
  paymentInstructions,
  profileSettings,
}: {
  registrations: RegistrationInfo[];
  paymentInstructions: string;
  profileSettings?: ProfileSettings;
}) {
  const settingsForm = profileSettings ? <ProfileSettingsForm initial={profileSettings} /> : null;
  if (registrations.length === 0) {
    return (
      <>
        {settingsForm}
        <div className="card mt-6 p-6">
          <p>You have not registered for any segment yet.</p>
          <Link href="/events" className="btn mt-3">Browse events</Link>
        </div>
      </>
    );
  }
  return (
    <div className="mt-6 space-y-4">
      {settingsForm}
      {registrations.map((r) => (
        <div key={r.id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-bold">{r.segmentTitle}</h3>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                {r.eventTitle}
                {r.teamName ? ` · Team: ${r.teamName}` : ""}
              </p>
              <p className="mt-1 text-sm">
                Fee due: <b>{r.feeDue}</b> · Status:{" "}
                <b
                  className={
                    r.paymentStatus === "paid"
                      ? "text-green-600"
                      : r.paymentStatus === "pending"
                        ? "text-amber-600"
                        : "text-red-600"
                  }
                >
                  {r.paymentStatus === "paid"
                    ? "Paid"
                    : r.paymentStatus === "pending"
                      ? "Pending verification"
                      : "Unpaid"}
                </b>
                {r.enteredAt ? " · Entered ✓" : ""}
              </p>
              {r.transactions.length > 0 && (
                <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                  Submitted transaction(s): {r.transactions.join(", ")}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admit/${r.id}`} className="btn-outline px-3 py-1.5 text-sm">
                Admit card
              </Link>
              {r.certificateId && (
                <Link href={`/certificate/${r.certificateId}`} className="btn px-3 py-1.5 text-sm">
                  Certificate
                </Link>
              )}
            </div>
          </div>
          {r.paymentStatus !== "paid" && r.feeDue > 0 && (
            <>
              <p className="mt-3 text-sm" style={{ color: "var(--color-muted)" }}>
                {paymentInstructions}
              </p>
              <PaymentForm registrationId={r.id} />
            </>
          )}
          {r.certificateCode && (
            <p className="mt-2 text-xs" style={{ color: "var(--color-muted)" }}>
              Certificate code: {r.certificateCode}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
