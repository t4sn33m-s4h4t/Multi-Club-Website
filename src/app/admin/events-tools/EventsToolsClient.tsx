"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface EventOption { id: string; title: string; published: boolean; recurrence: string; startDate: string | null }
interface SegmentOption {
  id: string; title: string; roundsEnabled: boolean; currentRound: number;
  registrations: { id: string; label: string; round: number; roundStatus: string }[];
}

export default function EventsToolsClient({ events, segments }:
  { events: EventOption[]; segments: SegmentOption[] }) {
  const router = useRouter();
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [segmentId, setSegmentId] = useState(segments[0]?.id ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const segment = segments.find((s) => s.id === segmentId);

  async function call(path: string, body: unknown, done: (data: Record<string, unknown>) => string) {
    setMessage("");
    const res = await fetch(path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? done(data) : data.error || "Failed.");
    if (res.ok) { setSelected([]); router.refresh(); }
  }
  return (
    <div className="space-y-6">
      {message && <p className="card p-4 font-medium">{message}</p>}
      <section className="card space-y-3 p-5">
        <h2 className="font-bold">Clone or expand an event</h2>
        <select className="input" value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">Select event</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}{e.published ? "" : " (draft)"}{e.recurrence ? ` · repeats ${e.recurrence}` : ""}
              {e.startDate ? ` · ${new Date(e.startDate).toLocaleDateString()}` : ""}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={!eventId}
            onClick={() => call("/api/events/clone", { eventId }, (d) => `Cloned as a draft event. New ID: ${d.eventId}`)}>
            Clone event (with segments & add-ons)
          </button>
          <button className="btn-outline" disabled={!eventId}
            onClick={() => call("/api/events/recurrence", { eventId }, (d) => `Created ${d.created} recurring occurrence(s).`)}>
            Expand recurring occurrences
          </button>
        </div>
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          Recurrence uses the event&apos;s weekly/monthly setting and repeat-until date. Already-created occurrences are skipped.
        </p>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-bold">Multi-round promotion</h2>
        <select className="input" value={segmentId} onChange={(e) => { setSegmentId(e.target.value); setSelected([]); }}>
          <option value="">Select segment</option>
          {segments.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}{s.roundsEnabled ? ` · round ${s.currentRound}` : " · rounds off"}
            </option>
          ))}
        </select>
        {segment && (
          <>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {segment.registrations.map((r) => (
                <label key={r.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selected.includes(r.id)}
                    onChange={(e) => setSelected(e.target.checked ? [...selected, r.id] : selected.filter((x) => x !== r.id))} />
                  <span>{r.label} · round {r.round} ({r.roundStatus})</span>
                </label>
              ))}
              {segment.registrations.length === 0 && <p>No registrations in this segment.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn" disabled={selected.length === 0}
                onClick={() => call("/api/rounds/promote", { segmentId, registrationIds: selected, action: "promote" },
                  (d) => `Promoted ${d.updated} registration(s). Segment is now at round ${d.currentRound}.`)}>
                Promote selected ({selected.length})
              </button>
              <button className="btn-outline" disabled={selected.length === 0}
                onClick={() => call("/api/rounds/promote", { segmentId, registrationIds: selected, action: "eliminate" },
                  (d) => `Eliminated ${d.updated} registration(s).`)}>
                Eliminate selected
              </button>
            </div>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>Participants are notified automatically.</p>
          </>
        )}
      </section>
    </div>
  );
}
