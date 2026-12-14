"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BookingForm({ facilities }: { facilities: { id: string; name: string }[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        facilityId: fd.get("facilityId"),
        title: fd.get("title"),
        startsAt: new Date(String(fd.get("startsAt"))).toISOString(),
        endsAt: new Date(String(fd.get("endsAt"))).toISOString(),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? "Booking confirmed." : data.error || "Could not book.");
    if (res.ok) router.refresh();
  }
  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <h2 className="font-bold">Book a facility</h2>
      <select name="facilityId" className="input w-full" required>
        {facilities.map((f) => (
          <option key={f.id} value={f.id}>{f.name}</option>
        ))}
      </select>
      <input name="title" className="input w-full" placeholder="Purpose (e.g. Weekly meeting)" />
      <label className="block text-sm">Starts
        <input name="startsAt" type="datetime-local" className="input w-full" required />
      </label>
      <label className="block text-sm">Ends
        <input name="endsAt" type="datetime-local" className="input w-full" required />
      </label>
      <button className="btn" type="submit">Book</button>
      {msg && <p className="text-sm">{msg}</p>}
    </form>
  );
}
