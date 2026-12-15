"use client";

import { useEffect, useState, type CSSProperties } from "react";

interface Parts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function partsUntil(target: number): Parts {
  const diff = Math.max(0, target - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const TAGS: { key: keyof Parts; label: string; from: string; to: string; delay: string }[] = [
  { key: "days", label: "Days", from: "2deg", to: "-1.4deg", delay: "0s" },
  { key: "hours", label: "Hours", from: "-1.6deg", to: "1.8deg", delay: "0.7s" },
  { key: "minutes", label: "Minutes", from: "1.4deg", to: "-2deg", delay: "1.3s" },
  { key: "seconds", label: "Seconds", from: "-2deg", to: "1.5deg", delay: "1.9s" },
];

/**
 * Countdown to the next event, drawn as tags hanging from a rail.
 * Each tag swings gently on its string with its own phase.
 * Rendered on the homepage under the festival theme.
 */
export default function FestivalCountdown({
  targetIso,
  title,
}: {
  targetIso: string;
  title: string;
}) {
  const target = new Date(targetIso).getTime();
  const [parts, setParts] = useState<Parts | null>(null);

  useEffect(() => {
    setParts(partsUntil(target));
    const id = setInterval(() => setParts(partsUntil(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (!parts || (parts.days === 0 && parts.hours === 0 && parts.minutes === 0 && parts.seconds === 0)) {
    return null;
  }

  return (
    <section className="fest-countdown py-14">
      <h2 className="fest-heading text-2xl font-bold">{title}</h2>
      <div className="fest-countdown-rail">
        {TAGS.map((tag) => (
          <div
            key={tag.key}
            className="fest-tag"
            style={
              {
                "--swing-from": tag.from,
                "--swing-to": tag.to,
                animationDelay: tag.delay,
              } as CSSProperties
            }
          >
            <div className="fest-tag-value">
              {String(parts[tag.key]).padStart(2, "0")}
            </div>
            <div className="fest-tag-label">{tag.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
