"use client";
import { useState } from "react";
import SegmentRegister, { type SegmentInfo } from "./SegmentRegister";

interface HiddenSegment extends SegmentInfo {
  titleEn: string; descriptionEn: string; deadline: string | null;
  registrationOpen: boolean; seatLimit: number; registrations: number;
}

export default function HiddenSegments({ eventId, loggedIn }: { eventId: string; loggedIn: boolean }) {
  const [code, setCode] = useState("");
  const [segments, setSegments] = useState<HiddenSegment[]>([]);
  const [error, setError] = useState("");
  async function reveal(e: React.FormEvent) {
    e.preventDefault(); setError("");
    const res = await fetch("/api/events/hidden", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, accessCode: code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Could not reveal hidden segments."); return; }
    setSegments((data.segments ?? []).map((s: Record<string, unknown>) => ({
      ...s, title: s.titleEn, needsAccessCode: true,
    })));
  }
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold">Have an access code?</h2>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Some segments are invite-only. Enter your code to see and register for them.
      </p>
      <form onSubmit={reveal} className="mt-3 flex max-w-md gap-2">
        <input className="input" placeholder="Access code" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn shrink-0">Reveal</button>
      </form>
      {error && <p className="mt-2 font-medium text-red-600">{error}</p>}
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {segments.map((segment) => {
          const seatsLeft = segment.seatLimit > 0 ? segment.seatLimit - segment.registrations : null;
          const closed = !segment.registrationOpen ||
            (segment.deadline ? new Date(segment.deadline) < new Date() : false) ||
            (seatsLeft !== null && seatsLeft <= 0);
          return (
            <div key={segment.id} className="space-y-3">
              <div className="card p-5">
                <h3 className="font-bold">{segment.titleEn}</h3>
                <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{segment.descriptionEn}</p>
                <p className="mt-2 text-sm font-medium">Fee: {segment.fee === 0 ? "Free" : segment.fee}</p>
              </div>
              {closed ? <p className="card p-4 font-medium">Registration closed.</p>
                : <SegmentRegister segment={segment} loggedIn={loggedIn} initialAccessCode={code} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
