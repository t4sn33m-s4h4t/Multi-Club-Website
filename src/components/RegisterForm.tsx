"use client";

import { useState } from "react";
import Link from "next/link";

export interface SegmentInfo {
  id: string;
  title: string;
  type: string;
  fee: number;
  minTeamSize: number;
  maxTeamSize: number;
  customFields: { key: string; label: string; type?: string; required?: boolean }[];
}

export default function RegisterForm({
  segment,
  loggedIn,
}: {
  segment: SegmentInfo;
  loggedIn: boolean;
}) {
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState<string[]>([""]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [couponCode, setCouponCode] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  if (!loggedIn) {
    return (
      <div className="card p-4">
        <p className="font-medium">Login to register for this segment.</p>
        <div className="mt-3 flex gap-2">
          <Link href="/login" className="btn">Login</Link>
          <Link href="/register" className="btn-outline">Create account</Link>
        </div>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/register-segment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segmentId: segment.id,
        teamName,
        members: members.filter(Boolean),
        customAnswers: answers,
        couponCode,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Registration failed.");
      return;
    }
    setDone(
      data.feeDue > 0
        ? `Registered. Fee due: ${data.feeDue}. Pay and submit your transaction ID from your profile.`
        : "Registered successfully. See your admit card in your profile."
    );
  }

  if (done) {
    return (
      <div className="card p-4">
        <p className="font-medium">{done}</p>
        <Link href="/profile" className="btn mt-3">Go to my profile</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-4">
      <h3 className="font-bold">Register: {segment.title}</h3>
      {segment.type === "team" && (
        <>
          <div>
            <label className="label">Team name *</label>
            <input className="input" required value={teamName} onChange={(e) => setTeamName(e.target.value)} />
          </div>
          <div>
            <label className="label">
              Team members (excluding you, {segment.minTeamSize - 1} to {segment.maxTeamSize - 1})
            </label>
            {members.map((member, i) => (
              <input
                key={i}
                className="input mb-2"
                placeholder={`Member ${i + 1} name`}
                value={member}
                onChange={(e) => {
                  const next = [...members];
                  next[i] = e.target.value;
                  setMembers(next);
                }}
              />
            ))}
            {members.length < segment.maxTeamSize - 1 && (
              <button type="button" className="btn-outline px-3 py-1 text-sm" onClick={() => setMembers([...members, ""])}>
                Add member
              </button>
            )}
          </div>
        </>
      )}
      {segment.customFields.map((field) => (
        <div key={field.key}>
          <label className="label">
            {field.label}
            {field.required ? " *" : ""}
          </label>
          <input
            className="input"
            required={field.required}
            value={answers[field.key] ?? ""}
            onChange={(e) => setAnswers({ ...answers, [field.key]: e.target.value })}
          />
        </div>
      ))}
      {segment.fee > 0 && (
        <div>
          <label className="label">Coupon code (optional)</label>
          <input className="input" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
        </div>
      )}
      {error && <p className="font-medium text-red-600">{error}</p>}
      <button className="btn w-full" disabled={busy}>
        {busy ? "Registering..." : "Register now"}
      </button>
    </form>
  );
}
