"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const SECTION_LABELS: Record<string, string> = {
  hero: "Hero", about: "About", events: "Events", notices: "Notices",
  gallery: "Gallery", blog: "Blog", sponsors: "Sponsors", faq: "FAQ",
};

const TABS = [
  "General",
  "Reading",
  "Discussion",
  "Permalinks",
  "SEO",
  "API",
  "Club & Theme",
  "Payments & Email",
] as const;

export default function SettingsPage() {
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [tab, setTab] = useState<(typeof TABS)[number]>("General");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => setForm(d.settings ?? {}))
      .catch(() => null);
  }, []);

  const set = (key: string, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const sections = (form.sections ?? {}) as Record<string, boolean>;
  const features = (form.features ?? {}) as Record<string, boolean>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/settings", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMessage(res.ok ? "Settings saved." : data.error || "Save failed.");
  }

  async function upload(field: string, file: File) {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (res.ok) set(field, data.url);
    else setMessage(data.error || "Upload failed.");
  }

  function generateApiKey() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const key = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    set("apiKey", key);
    setMessage("New API key generated. Press Save settings to activate it; the old key stops working then.");
  }

  const text = (key: string, label: string, type = "text") => (
    <div>
      <label className="label">{label}</label>
      <input className="input" type={type} value={String(form[key] ?? "")} onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  return (
    <div>
      <h1 className="text-3xl font-bold">Settings</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={tab === name ? "btn px-4 py-2" : "btn-outline px-4 py-2"}
          >
            {name}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-8">
        {tab === "General" && (
          <section className="card space-y-4 p-6">
            <h2 className="font-bold">General</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("clubName", "Club name")}
              {text("tagline", "Tagline")}
              <div>
                <label className="label">Default language</label>
                <select className="input" value={String(form.language ?? "en")} onChange={(e) => set("language", e.target.value)}>
                  <option value="en">English</option>
                  <option value="bn">Bangla</option>
                </select>
              </div>
              {text("timezone", "Timezone (e.g. Asia/Dhaka)")}
              {text("contactEmail", "Contact email")}
              {text("contactPhone", "Contact phone")}
              {text("address", "Address")}
              {text("facebookUrl", "Facebook URL")}
              {text("youtubeUrl", "YouTube URL")}
            </div>
            <div>
              <label className="label">About (English)</label>
              <textarea className="input" rows={4} value={String(form.aboutEn ?? "")} onChange={(e) => set("aboutEn", e.target.value)} />
            </div>
            <div>
              <label className="label">About (Bangla)</label>
              <textarea className="input" rows={4} value={String(form.aboutBn ?? "")} onChange={(e) => set("aboutBn", e.target.value)} />
            </div>
          </section>
        )}

        {tab === "Reading" && (
          <section className="card space-y-4 p-6">
            <h2 className="font-bold">Reading</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Homepage shows</label>
                <select className="input" value={String(form.homepageType ?? "sections")} onChange={(e) => set("homepageType", e.target.value)}>
                  <option value="sections">Homepage sections (hero, events, blog...)</option>
                  <option value="page">A static page</option>
                </select>
              </div>
              {text("homepagePageSlug", "Static homepage slug (when chosen above)")}
              {text("postsPerPage", "Blog posts per page", "number")}
            </div>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Section order and on/off switches live in the{" "}
              <Link href="/admin/customizer" className="underline">Customizer</Link>.
            </p>
          </section>
        )}

        {tab === "Discussion" && (
          <section className="card space-y-4 p-6">
            <h2 className="font-bold">Discussion</h2>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={features.comments === true}
                onChange={(e) => set("features", { ...features, comments: e.target.checked })}
              />
              Allow comments on blog posts and pages
            </label>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Every comment waits in the moderation queue until a moderator
              approves it at Admin &gt; Comments. Guests must give a name and
              email; the email is never shown publicly. Moderators&apos; own
              comments are approved immediately. Turning comments off hides
              existing comments but keeps them.
            </p>
            <Link href="/admin/comments" className="btn-outline">
              Open comment moderation
            </Link>
          </section>
        )}

        {tab === "Permalinks" && (
          <section className="card space-y-4 p-6">
            <h2 className="font-bold">Permalinks</h2>
            <div className="max-w-md">
              <label className="label">URL style for pages and posts</label>
              <select className="input" value={String(form.permalinkStyle ?? "slug")} onChange={(e) => set("permalinkStyle", e.target.value)}>
                <option value="slug">Slug: /blog/my-first-post</option>
                <option value="id">ID: /blog/clx123abc</option>
              </select>
            </div>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Slugs are friendlier for sharing and search engines, and you can
              edit each slug in the editor. Keep the slug style unless you have
              a reason to change; switching styles changes public URLs, so old
              shared links may stop working.
            </p>
          </section>
        )}

        {tab === "SEO" && (
          <section className="card space-y-4 p-6">
            <h2 className="font-bold">SEO</h2>
            <div className="space-y-4">
              {text("seoTitle", "Site title for search engines (blank = club name)")}
              <div>
                <label className="label">Site description for search engines</label>
                <textarea className="input" rows={3} value={String(form.seoDescription ?? "")} onChange={(e) => set("seoDescription", e.target.value)} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="btn-outline">
                View sitemap.xml
              </a>
              <a href="/robots.txt" target="_blank" rel="noreferrer" className="btn-outline">
                View robots.txt
              </a>
            </div>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              The sitemap lists the homepage, enabled module pages, and
              published public pages, posts and events. Submit it to Google
              Search Console once your domain is live.
            </p>
          </section>
        )}

        {tab === "API" && (
          <section className="card space-y-4 p-6">
            <h2 className="font-bold">Public REST API</h2>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.apiEnabled !== false}
                onChange={(e) => set("apiEnabled", e.target.checked)}
              />
              Enable the read-only public API
            </label>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              {text("apiKey", "API key (blank = open access)")}
              <button type="button" className="btn-outline" onClick={generateApiKey}>
                Generate new key
              </button>
            </div>
            <div className="text-sm" style={{ color: "var(--color-muted)" }}>
              <p>Endpoints (published content only, paginated with ?page= and ?perPage=):</p>
              <ul className="mt-1 list-disc pl-5 font-mono text-xs">
                <li>GET /api/public/events</li>
                <li>GET /api/public/posts</li>
                <li>GET /api/public/notices</li>
              </ul>
              <p className="mt-2">
                When a key is set, callers must send it as the X-API-Key
                header. The REST API module must also be active in{" "}
                <Link href="/admin/modules" className="underline">Modules</Link>.
              </p>
            </div>
          </section>
        )}

        {tab === "Club & Theme" && (
          <>
            <section className="card space-y-4 p-6">
              <h2 className="font-bold">Club identity</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {text("logoUrl", "Logo URL")}
                <div>
                  <label className="label">Upload logo</label>
                  <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload("logoUrl", e.target.files[0])} />
                </div>
                <div>
                  <label className="label">Club type</label>
                  <select className="input" value={String(form.clubType ?? "general")} onChange={(e) => set("clubType", e.target.value)}>
                    {["it", "science", "sports", "cultural", "social", "general"].map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
              </div>
            </section>

            <section className="card space-y-4 p-6">
              <h2 className="font-bold">Theme and colors</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label">Theme</label>
                  <select className="input" value={String(form.theme ?? "classic")} onChange={(e) => set("theme", e.target.value)}>
                    <option value="classic">Classic</option>
                    <option value="bold">Bold</option>
                    <option value="minimal">Minimal</option>
                    <option value="festival">Festival</option>
                  </select>
                </div>
                <div>
                  <label className="label">Main color</label>
                  <input type="color" className="h-11 w-full" value={String(form.colorPrimary ?? "#2563eb")} onChange={(e) => set("colorPrimary", e.target.value)} />
                </div>
                <div>
                  <label className="label">Accent color</label>
                  <input type="color" className="h-11 w-full" value={String(form.colorAccent ?? "#f59e0b")} onChange={(e) => set("colorAccent", e.target.value)} />
                </div>
              </div>
              <div>
                <p className="label">Homepage sections</p>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(SECTION_LABELS).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={sections[key] !== false}
                        onChange={(e) => set("sections", { ...sections, [key]: e.target.checked })}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                For live preview, fonts, header/footer text and custom CSS use
                the <Link href="/admin/customizer" className="underline">Customizer</Link>.
              </p>
            </section>
          </>
        )}

        {tab === "Payments & Email" && (
          <>
            <section className="card space-y-4 p-6">
              <h2 className="font-bold">Payment and certificate</h2>
              <div>
                <label className="label">Payment instructions shown to participants</label>
                <textarea className="input" rows={3} value={String(form.paymentInstructions ?? "")} onChange={(e) => set("paymentInstructions", e.target.value)} />
              </div>
              {text("certificateBackground", "Certificate background image URL")}
              <div>
                <label className="label">Upload certificate background</label>
                <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload("certificateBackground", e.target.files[0])} />
                <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
                  Name, segment, code and QR print on top of this image.
                </p>
              </div>
            </section>

            <section className="card space-y-4 p-6">
              <h2 className="font-bold">Email (SMTP)</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {text("smtpHost", "SMTP host")}
                {text("smtpPort", "SMTP port")}
                {text("smtpUser", "SMTP username")}
                {text("smtpPass", form.smtpPassSet ? "SMTP password (saved, type to change)" : "SMTP password", "password")}
                {text("smtpFrom", "From address")}
              </div>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                Send a test message from{" "}
                <Link href="/admin/health" className="underline">Site Health</Link>.
              </p>
            </section>

            <section className="card space-y-4 p-6">
              <h2 className="font-bold">Cloudinary image storage</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {text("cloudinaryName", "Cloud name")}
                {text("cloudinaryKey", "API key")}
                {text("cloudinarySecret", form.cloudinarySecretSet ? "API secret (saved, type to change)" : "API secret", "password")}
              </div>
            </section>
          </>
        )}

        {message && <p className="font-medium">{message}</p>}
        <button className="btn" disabled={busy}>{busy ? "Saving..." : "Save settings"}</button>
      </form>
    </div>
  );
}
