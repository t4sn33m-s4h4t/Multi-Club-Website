"use client";

import { useEffect, useMemo, useState } from "react";

const SECTION_LABELS: Record<string, string> = {
  hero: "Hero",
  about: "About",
  events: "Events",
  notices: "Notices",
  gallery: "Gallery",
  blog: "Blog",
  sponsors: "Sponsors",
  faq: "FAQ",
};
const ALL_SECTIONS = Object.keys(SECTION_LABELS);

const FONTS: [string, string][] = [
  ["", "Theme default"],
  ["'Segoe UI', system-ui, sans-serif", "Segoe UI / system"],
  ["Georgia, 'Times New Roman', serif", "Georgia (serif)"],
  ["'Hind Siliguri', 'Noto Sans Bengali', sans-serif", "Hind Siliguri (Bangla friendly)"],
  ["'Noto Sans Bengali', sans-serif", "Noto Sans Bengali"],
  ["Verdana, Geneva, sans-serif", "Verdana"],
  ["'Trebuchet MS', sans-serif", "Trebuchet MS"],
  ["'Courier New', monospace", "Courier New (mono)"],
];

export default function CustomizerPage() {
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [order, setOrder] = useState<string[]>(ALL_SECTIONS);
  const [message, setMessage] = useState("Loading customizer...");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/customizer")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          setMessage(data.error || "Could not load the customizer.");
          return;
        }
        const s = data.settings || {};
        setForm(s);
        let saved: string[] = [];
        try {
          saved = JSON.parse(String(s.sectionsOrder || "[]"));
        } catch {
          saved = [];
        }
        const merged = [
          ...saved.filter((k) => ALL_SECTIONS.includes(k)),
          ...ALL_SECTIONS.filter((k) => !saved.includes(k)),
        ];
        setOrder(merged);
        setMessage("");
      })
      .catch(() => setMessage("Could not load the customizer."));
  }, []);

  const set = (key: string, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const sections = (form.sections ?? {}) as Record<string, boolean>;

  const preview = useMemo(
    () => ({
      theme: String(form.theme || "classic"),
      primary: String(form.colorPrimary || "#2563eb"),
      accent: String(form.colorAccent || "#f59e0b"),
      font: String(form.fontFamily || ""),
      clubName: String(form.clubName || "My Club"),
      tagline: String(form.tagline || ""),
      logoUrl: String(form.logoUrl || ""),
      headerText: String(form.headerText || ""),
      footerText: String(form.footerText || ""),
    }),
    [form]
  );
  const dark = preview.theme === "bold" || preview.theme === "festival";

  function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  }

  async function uploadLogo(file: File) {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (res.ok) set("logoUrl", data.url);
    else setMessage(data.error || "Logo upload failed.");
  }

  async function save() {
    setBusy(true);
    const res = await fetch("/api/admin/customizer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        theme: form.theme,
        colorPrimary: form.colorPrimary,
        colorAccent: form.colorAccent,
        logoUrl: form.logoUrl,
        fontFamily: form.fontFamily,
        headerText: form.headerText,
        footerText: form.footerText,
        customCss: form.customCss,
        clubName: form.clubName,
        tagline: form.tagline,
        sections,
        sectionsOrder: JSON.stringify(order),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setForm(data.settings || form);
      setMessage("Customizer saved. The live site now uses these settings.");
    } else {
      setMessage(data.error || "Save failed.");
    }
  }

  const text = (key: string, label: string) => (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={String(form[key] ?? "")} onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  return (
    <div>
      <h1 className="text-3xl font-bold">Customizer</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Changes preview live on the right. Nothing goes to the real site until
        you press Save.
      </p>
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="font-bold">Identity</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("clubName", "Club name")}
              {text("tagline", "Tagline")}
              {text("logoUrl", "Logo URL")}
              <div>
                <label className="label">Upload logo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])}
                />
              </div>
              {text("headerText", "Header text (small line above menu)")}
              {text("footerText", "Footer text")}
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-bold">Theme, colors and font</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Theme</label>
                <select className="input" value={preview.theme} onChange={(e) => set("theme", e.target.value)}>
                  <option value="classic">Classic</option>
                  <option value="bold">Bold</option>
                  <option value="minimal">Minimal</option>
                  <option value="festival">Festival</option>
                </select>
              </div>
              <div>
                <label className="label">Main color</label>
                <input type="color" className="h-11 w-full" value={preview.primary} onChange={(e) => set("colorPrimary", e.target.value)} />
              </div>
              <div>
                <label className="label">Accent color</label>
                <input type="color" className="h-11 w-full" value={preview.accent} onChange={(e) => set("colorAccent", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Font family</label>
              <select className="input" value={preview.font} onChange={(e) => set("fontFamily", e.target.value)}>
                {FONTS.map(([value, label]) => (
                  <option key={label} value={value}>
                    {label}
                  </option>
                ))}
                {preview.font && !FONTS.some(([v]) => v === preview.font) && (
                  <option value={preview.font}>{preview.font}</option>
                )}
              </select>
            </div>
          </section>

          <section className="card space-y-3 p-5">
            <h2 className="font-bold">Homepage sections</h2>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Reorder with Up/Down and switch sections on or off.
            </p>
            {order.map((key, index) => (
              <div key={key} className="flex items-center gap-3">
                <label className="flex flex-1 items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={sections[key] !== false}
                    onChange={(e) => set("sections", { ...sections, [key]: e.target.checked })}
                  />
                  {SECTION_LABELS[key]}
                </label>
                <button type="button" className="btn-outline px-2 py-1 text-xs" disabled={index === 0} onClick={() => moveSection(index, -1)}>
                  Up
                </button>
                <button type="button" className="btn-outline px-2 py-1 text-xs" disabled={index === order.length - 1} onClick={() => moveSection(index, 1)}>
                  Down
                </button>
              </div>
            ))}
          </section>

          <section className="card space-y-3 p-5">
            <h2 className="font-bold">Custom CSS</h2>
            <textarea
              className="input font-mono text-sm"
              rows={6}
              placeholder={".card { border-width: 2px; }"}
              value={String(form.customCss ?? "")}
              onChange={(e) => set("customCss", e.target.value)}
            />
            <p className="text-xs" style={{ color: "var(--color-muted)" }}>
              Added to every page. Use it carefully; broken CSS can hide content.
            </p>
          </section>

          <button className="btn" disabled={busy} onClick={save}>
            {busy ? "Saving..." : "Save customizer"}
          </button>
        </div>

        {/* Live preview mock */}
        <div className="card overflow-hidden">
          <p className="border-b px-4 py-2 text-xs font-bold uppercase tracking-wide" style={{ borderColor: "var(--color-line)" }}>
            Live preview
          </p>
          <div
            style={{
              background: dark ? "#0b1120" : "#ffffff",
              color: dark ? "#f1f5f9" : "#0f172a",
              fontFamily: preview.font || undefined,
            }}
            className="p-5"
          >
            {preview.headerText && (
              <p className="mb-2 text-center text-xs" style={{ color: preview.accent }}>
                {preview.headerText}
              </p>
            )}
            <div className="flex items-center gap-2">
              {preview.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.logoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <span className="inline-block h-9 w-9 rounded-full" style={{ background: preview.primary }} />
              )}
              <span className="font-bold">{preview.clubName}</span>
              <span className="flex-1" />
              <span className="text-xs opacity-70">Home · Events · Blog · Notices</span>
            </div>

            {order
              .filter((key) => sections[key] !== false)
              .map((key) => (
                <div key={key} className="mt-6">
                  {key === "hero" ? (
                    <div className="py-4 text-center">
                      <p className="text-2xl font-bold">{preview.clubName}</p>
                      <p className="mt-1 text-sm opacity-80">{preview.tagline}</p>
                      <span
                        className="mt-3 inline-block px-4 py-2 text-sm font-semibold text-white"
                        style={{ background: preview.primary, borderRadius: preview.theme === "minimal" ? 4 : 12 }}
                      >
                        See events
                      </span>
                    </div>
                  ) : (
                    <>
                      <p className="font-bold" style={{ color: preview.primary }}>
                        {SECTION_LABELS[key]}
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="p-2"
                            style={{
                              border: `1px solid ${dark ? "#1e293b" : "#e2e8f0"}`,
                              borderRadius: preview.theme === "minimal" ? 4 : 12,
                            }}
                          >
                            <div
                              className="h-8"
                              style={{ background: i === 1 ? preview.accent : preview.primary, opacity: 0.85, borderRadius: 6 }}
                            />
                            <div className="mt-2 h-2 w-4/5 bg-current opacity-40" />
                            <div className="mt-1 h-2 w-3/5 bg-current opacity-25" />
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ))}

            <p className="mt-8 border-t pt-3 text-center text-xs opacity-70" style={{ borderColor: dark ? "#1e293b" : "#e2e8f0" }}>
              {preview.footerText || `© ${preview.clubName}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
