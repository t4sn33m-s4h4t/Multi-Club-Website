"use client";
import { useEffect, useState } from "react";

export default function Countdown({ targetIso, label = "Starts in" }: { targetIso: string; label?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) return <p className="font-semibold">Happening now or already started.</p>;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  const units: [number, string][] = [[days, "days"], [hours, "hours"], [minutes, "minutes"], [seconds, "seconds"]];
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{label}</p>
      <div className="mt-2 flex gap-2">
        {units.map(([value, unit]) => (
          <div key={unit} className="card min-w-[68px] p-3 text-center">
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs" style={{ color: "var(--color-muted)" }}>{unit}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
