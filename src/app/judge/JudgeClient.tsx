"use client";

import { useCallback, useEffect, useState } from "react";

interface Registration {
  id: string;
  teamName: string;
  user: { name: string; email: string };
}
interface Score {
  registrationId: string;
  judgeId: string;
  points: number;
}
interface Submission {
  id: string; registrationId: string; segmentId: string;
  title: string; fileUrl: string; linkUrl: string; note: string; createdAt: string;
}
interface Segment {
  id: string;
  titleEn: string;
  event: { titleEn: string };
  registrations: Registration[];
  scores: Score[];
}

export default function JudgeClient() {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [points, setPoints] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/judge/scores");
    const data = await res.json().catch(() => ({ segments: [] }));
    if (!res.ok) setMessage(data.error || "Judge login required.");
    setSegments(data.segments ?? []);
    setSubmissions(data.submissions ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(segmentId: string, registrationId: string) {
    const value = points[registrationId];
    if (value === undefined || value === "") return;
    const res = await fetch("/api/judge/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segmentId, registrationId, points: Number(value) }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Score saved." : data.error || "Failed.");
    load();
  }

  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Judge Scoring</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Enter points for each participant or team. Rankings calculate
        automatically when the admin publishes results.
      </p>
      {message && <p className="mt-3 font-medium">{message}</p>}
      {segments.map((segment) => (
        <section key={segment.id} className="card mt-6 p-5">
          <h2 className="font-bold">
            {segment.event.titleEn} · {segment.titleEn}
          </h2>
          {submissions.filter((x) => x.segmentId === segment.id).length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="font-semibold">Submissions</h3>
              {submissions.filter((x) => x.segmentId === segment.id).map((sub) => {
                const owner = segment.registrations.find((r) => r.id === sub.registrationId);
                return (
                  <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded border p-3" style={{ borderColor: "var(--color-line)" }}>
                    <div>
                      <p className="font-semibold">{sub.title}</p>
                      <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                        {owner ? owner.teamName || owner.user.name : "Participant"} · {new Date(sub.createdAt).toLocaleString()}
                      </p>
                      {sub.note && <p className="text-sm">{sub.note}</p>}
                      <p className="flex gap-3 text-sm font-semibold">
                        {sub.fileUrl && <a className="underline" href={sub.fileUrl} target="_blank" rel="noreferrer">Open file</a>}
                        {sub.linkUrl && <a className="underline" href={sub.linkUrl} target="_blank" rel="noreferrer">Open link</a>}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <input className="input w-28" type="number" step="0.5" placeholder="Points"
                        value={points[sub.registrationId] ?? ""}
                        onChange={(e) => setPoints({ ...points, [sub.registrationId]: e.target.value })} />
                      <button className="btn px-4 py-2 text-sm" onClick={() => save(segment.id, sub.registrationId)}>Save score</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 space-y-3">
            {segment.registrations.map((r) => {
              const mine = segment.scores.find((s) => s.registrationId === r.id);
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{r.teamName || r.user.name}</p>
                    <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                      {r.user.name} · {r.user.email}
                      {mine ? ` · your score: ${mine.points}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      className="input w-28"
                      type="number"
                      step="0.5"
                      placeholder="Points"
                      value={points[r.id] ?? ""}
                      onChange={(e) => setPoints({ ...points, [r.id]: e.target.value })}
                    />
                    <button className="btn px-4 py-2 text-sm" onClick={() => save(segment.id, r.id)}>
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
            {segment.registrations.length === 0 && <p>No registrations yet.</p>}
          </div>
        </section>
      ))}
      {segments.length === 0 && <p className="mt-6">No segments assigned.</p>}
    </div>
  );
}
