"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface ThemeDef {
  key: string;
  label: string;
  description: string;
  surface: string;
  ink: string;
  radius: string;
  defaults: { colorPrimary: string; colorAccent: string; fontFamily: string };
}

const THEMES: ThemeDef[] = [
  {
    key: "classic",
    label: "Classic",
    description: "Clean light layout with rounded cards. Works for every club type.",
    surface: "#ffffff",
    ink: "#0f172a",
    radius: "12px",
    defaults: { colorPrimary: "#2563eb", colorAccent: "#f59e0b", fontFamily: "" },
  },
  {
    key: "bold",
    label: "Bold",
    description: "Dark, high-contrast look with larger rounding. Great for festivals.",
    surface: "#0b1120",
    ink: "#f1f5f9",
    radius: "16px",
    defaults: { colorPrimary: "#7c3aed", colorAccent: "#f43f5e", fontFamily: "" },
  },
  {
    key: "minimal",
    label: "Minimal",
    description: "Black and white, sharp corners, quiet typography.",
    surface: "#ffffff",
    ink: "#111111",
    radius: "4px",
    defaults: { colorPrimary: "#111111", colorAccent: "#111111", fontFamily: "" },
  },
  {
    key: "festival",
    label: "Festival",
    description:
      "Dark monochrome festival look: spotlight hero, display type, animated gradient cards, hanging countdown tags and a marquee strip.",
    surface: "#10101a",
    ink: "#f2f2f7",
    radius: "20px",
    defaults: { colorPrimary: "#9797a9", colorAccent: "#d4d4de", fontFamily: "" },
  },
];

export default function ThemesPage() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [message, setMessage] = useState("Loading themes...");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    fetch("/api/admin/customizer")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (r.ok) {
          setSettings(data.settings || {});
          setMessage("");
        } else setMessage(data.error || "Could not load themes.");
      })
      .catch(() => setMessage("Could not load themes."));
  }, []);

  function savedFor(theme: ThemeDef) {
    let all: Record<string, Record<string, string>> = {};
    try {
      all = JSON.parse(String(settings.themeSettings || "{}"));
    } catch {
      all = {};
    }
    return { ...theme.defaults, ...(all[theme.key] || {}) };
  }

  async function activate(theme: ThemeDef) {
    setBusy(theme.key);
    const saved = savedFor(theme);
    const res = await fetch("/api/admin/customizer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        theme: theme.key,
        colorPrimary: saved.colorPrimary,
        colorAccent: saved.colorAccent,
        fontFamily: saved.fontFamily || "",
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (res.ok) {
      setSettings(data.settings || {});
      setMessage(`${theme.label} theme activated with its saved colors.`);
    } else {
      setMessage(data.error || "Could not activate the theme.");
    }
  }

  const active = String(settings.theme || "classic");

  return (
    <div>
      <h1 className="text-3xl font-bold">Themes</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Each theme remembers its own colors and font. Fine-tune them in the{" "}
        <Link href="/admin/customizer" className="underline">
          Customizer
        </Link>
        .
      </p>
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {THEMES.map((theme) => {
          const saved = savedFor(theme);
          const isActive = active === theme.key;
          return (
            <div key={theme.key} className="card overflow-hidden">
              {/* CSS mock screenshot */}
              <div style={{ background: theme.surface, color: theme.ink }} className="p-4">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-6 w-6 rounded-full"
                    style={{ background: saved.colorPrimary }}
                  />
                  <span className="text-sm font-bold">{String(settings.clubName || "My Club")}</span>
                  <span className="flex-1" />
                  <span className="text-xs opacity-70">Events · Blog · Notices</span>
                </div>
                <p className="mt-5 text-lg font-bold leading-tight">
                  {String(settings.tagline || "Learn. Build. Grow together.")}
                </p>
                <div className="mt-3 flex gap-2">
                  <span
                    className="px-3 py-1 text-xs font-semibold text-white"
                    style={{ background: saved.colorPrimary, borderRadius: theme.radius }}
                  >
                    Join an event
                  </span>
                  <span
                    className="px-3 py-1 text-xs font-semibold"
                    style={{ border: `2px solid ${saved.colorAccent}`, borderRadius: theme.radius }}
                  >
                    About us
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="p-2"
                      style={{ border: `1px solid ${theme.ink}33`, borderRadius: theme.radius }}
                    >
                      <div className="h-8" style={{ background: i === 1 ? saved.colorAccent : saved.colorPrimary, borderRadius: theme.radius, opacity: 0.85 }} />
                      <div className="mt-2 h-2 w-4/5" style={{ background: theme.ink, opacity: 0.5 }} />
                      <div className="mt-1 h-2 w-3/5" style={{ background: theme.ink, opacity: 0.3 }} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-4">
                <p className="font-bold">
                  {theme.label}
                  {isActive && (
                    <span className="ml-2 rounded bg-green-600 px-2 py-0.5 text-xs text-white">
                      Active
                    </span>
                  )}
                </p>
                <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
                  {theme.description}
                </p>
                <p className="mt-2 flex items-center gap-2 text-xs">
                  <span className="inline-block h-4 w-4 rounded" style={{ background: saved.colorPrimary }} />
                  {saved.colorPrimary}
                  <span className="inline-block h-4 w-4 rounded" style={{ background: saved.colorAccent }} />
                  {saved.colorAccent}
                  {saved.fontFamily ? <span>· {saved.fontFamily.split(",")[0]}</span> : null}
                </p>
                <button
                  className={isActive ? "btn-outline mt-3" : "btn mt-3"}
                  disabled={isActive || busy === theme.key}
                  onClick={() => activate(theme)}
                >
                  {isActive ? "Currently active" : busy === theme.key ? "Activating..." : "Activate"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
