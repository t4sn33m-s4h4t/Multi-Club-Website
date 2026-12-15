"use client";

import { useEffect } from "react";

export interface SponsorItem {
  id: string;
  name: string;
  logoUrl: string;
  website: string;
  tier: string;
}

/** Bigger tiers render bigger. Unknown tiers get the base size. */
function tierSize(tier: string): { logo: number; text: string } {
  const t = tier.toLowerCase();
  if (t.includes("title") || t.includes("platinum") || t.includes("gold"))
    return { logo: 96, text: "text-lg" };
  if (t.includes("silver")) return { logo: 72, text: "text-base" };
  return { logo: 52, text: "text-sm" };
}

/**
 * Sponsor logos sized by tier, with view tracking (once per mount)
 * and click tracking through /api/sponsors/click/[id].
 * Coordinator: render on the homepage when the sponsors feature is on,
 * passing sponsors ordered by sortOrder.
 */
export default function SponsorStrip({ sponsors }: { sponsors: SponsorItem[] }) {
  useEffect(() => {
    if (!sponsors.length) return;
    fetch("/api/sponsors/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: sponsors.map((s) => s.id) }),
    }).catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!sponsors.length) return null;
  return (
    <section className="sponsor-band py-8">
      <h2 className="text-center text-xl font-bold">Our Sponsors</h2>
      <div className="mt-5 flex flex-wrap items-end justify-center gap-8">
        {sponsors.map((s) => {
          const size = tierSize(s.tier);
          const inner = (
            <>
              {s.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.logoUrl}
                  alt={s.name}
                  style={{ height: size.logo, width: "auto", maxWidth: size.logo * 2.4 }}
                  className="object-contain"
                />
              ) : (
                <span className={`font-bold ${size.text}`}>{s.name}</span>
              )}
              {s.tier && (
                <span className="mt-1 block text-xs" style={{ color: "var(--color-muted)" }}>
                  {s.tier}
                </span>
              )}
            </>
          );
          return s.website ? (
            <a
              key={s.id}
              href={`/api/sponsors/click/${s.id}`}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="text-center hover:opacity-80"
              title={s.name}
            >
              {inner}
            </a>
          ) : (
            <div key={s.id} className="text-center" title={s.name}>
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}
