"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STEPS = ["Club", "Theme", "Language", "Admin", "Email", "Images", "Finish"];
const CLUB_TYPES = [
  ["it", "IT / Technology"],
  ["science", "Science"],
  ["sports", "Sports"],
  ["cultural", "Cultural"],
  ["social", "Social / Community"],
  ["general", "General"],
];
const THEMES = [
  ["classic", "Classic", "Clean light design, blue accent"],
  ["bold", "Bold", "Dark design, strong colors"],
  ["minimal", "Minimal", "Simple black and white"],
  ["festival", "Festival", "Dark spotlight hero, animated cards and countdown"],
];

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    clubName: "", tagline: "", logoUrl: "", clubType: "general",
    theme: "classic", colorPrimary: "#2563eb", colorAccent: "#f59e0b",
    language: "en", adminName: "", adminEmail: "", adminPassword: "",
    smtpHost: "", smtpPort: "587", smtpUser: "", smtpPass: "", smtpFrom: "",
    cloudinaryName: "", cloudinaryKey: "", cloudinarySecret: "",
    installDemo: true,
  });

  const set = (key: string, value: string | boolean) =>
    setForm((f) => ({
      ...f,
      [key]: value,
      ...(key === "theme" && value === "festival"
        ? { colorPrimary: "#9797a9", colorAccent: "#d4d4de" }
        : {}),
    }));

  async function finish() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Setup failed.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl py-12">
      <h1 className="text-3xl font-bold">Set up your club website</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Welcome. Answer a few questions and your website is ready. This
        wizard runs once and then locks.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <span
            key={label}
            className="rounded-full px-3 py-1 text-sm font-semibold"
            style={{
              background: i === step ? "var(--color-primary)" : "var(--color-line)",
              color: i === step ? "#fff" : "var(--color-ink)",
            }}
          >
            {i + 1}. {label}
          </span>
        ))}
      </div>

      <div className="card mt-6 space-y-4 p-6">
        {step === 0 && (
          <>
            <div>
              <label className="label">Club name *</label>
              <input className="input" value={form.clubName} onChange={(e) => set("clubName", e.target.value)} placeholder="e.g. Sunrise Science Club" />
            </div>
            <div>
              <label className="label">Tagline</label>
              <input className="input" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Learn. Build. Grow together." />
            </div>
            <div>
              <label className="label">Logo image URL (optional)</label>
              <input className="input" value={form.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className="label">Club type</label>
              <div className="grid gap-2 sm:grid-cols-2">
                {CLUB_TYPES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => set("clubType", value)}
                    className="card p-3 text-left font-medium"
                    style={form.clubType === value ? { borderColor: "var(--color-primary)", borderWidth: 2 } : {}}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {THEMES.map(([value, label, desc]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set("theme", value)}
                  className="card p-4 text-left"
                  style={form.theme === value ? { borderColor: "var(--color-primary)", borderWidth: 2 } : {}}
                >
                  <p className="font-bold">{label}</p>
                  <p className="text-sm" style={{ color: "var(--color-muted)" }}>{desc}</p>
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Main color</label>
                <input type="color" className="h-11 w-full" value={form.colorPrimary} onChange={(e) => set("colorPrimary", e.target.value)} />
              </div>
              <div>
                <label className="label">Accent color</label>
                <input type="color" className="h-11 w-full" value={form.colorAccent} onChange={(e) => set("colorAccent", e.target.value)} />
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["en", "English", "Default language: English"],
              ["bn", "বাংলা", "ডিফল্ট ভাষা: বাংলা"],
            ].map(([value, label, desc]) => (
              <button
                key={value}
                type="button"
                onClick={() => set("language", value)}
                className="card p-4 text-left"
                style={form.language === value ? { borderColor: "var(--color-primary)", borderWidth: 2 } : {}}
              >
                <p className="font-bold">{label}</p>
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>{desc}</p>
              </button>
            ))}
            <p className="text-sm sm:col-span-2" style={{ color: "var(--color-muted)" }}>
              Visitors can switch language anytime. You can write content in both languages.
            </p>
          </div>
        )}

        {step === 3 && (
          <>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              This becomes the club admin account. You can promote more admins later.
            </p>
            <div>
              <label className="label">Your name *</label>
              <input className="input" value={form.adminName} onChange={(e) => set("adminName", e.target.value)} />
            </div>
            <div>
              <label className="label">Email *</label>
              <input className="input" type="email" value={form.adminEmail} onChange={(e) => set("adminEmail", e.target.value)} />
            </div>
            <div>
              <label className="label">Password * (at least 8 characters)</label>
              <input className="input" type="password" value={form.adminPassword} onChange={(e) => set("adminPassword", e.target.value)} />
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Email is required: account verification and password reset
              depend on it. A test email is sent when you finish. For
              local testing only, use host <code>console</code> and emails
              print to the server console.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="label">SMTP host *</label>
                <input className="input" value={form.smtpHost} onChange={(e) => set("smtpHost", e.target.value)} placeholder="smtp.gmail.com" />
              </div>
              <div>
                <label className="label">Port</label>
                <input className="input" value={form.smtpPort} onChange={(e) => set("smtpPort", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">SMTP username</label>
              <input className="input" value={form.smtpUser} onChange={(e) => set("smtpUser", e.target.value)} />
            </div>
            <div>
              <label className="label">SMTP password / app password</label>
              <input className="input" type="password" value={form.smtpPass} onChange={(e) => set("smtpPass", e.target.value)} />
            </div>
            <div>
              <label className="label">From address</label>
              <input className="input" value={form.smtpFrom} onChange={(e) => set("smtpFrom", e.target.value)} placeholder="club@example.com" />
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Images (gallery, logos, banners) are stored on Cloudinary,
              which has a free tier. Create a free account at
              cloudinary.com and paste the details. You can also skip and
              add them later in Settings; until then uploads stay on the
              server, which is fine for local testing.
            </p>
            <div>
              <label className="label">Cloud name</label>
              <input className="input" value={form.cloudinaryName} onChange={(e) => set("cloudinaryName", e.target.value)} />
            </div>
            <div>
              <label className="label">API key</label>
              <input className="input" value={form.cloudinaryKey} onChange={(e) => set("cloudinaryKey", e.target.value)} />
            </div>
            <div>
              <label className="label">API secret</label>
              <input className="input" type="password" value={form.cloudinarySecret} onChange={(e) => set("cloudinarySecret", e.target.value)} />
            </div>
          </>
        )}

        {step === 6 && (
          <>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.installDemo}
                onChange={(e) => set("installDemo", e.target.checked)}
              />
              <span>
                Install sample demo content (example event, segments,
                notices, blog post, pages). Recommended so you can see how
                everything looks. Delete or edit it anytime.
              </span>
            </label>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Club: <b>{form.clubName || "-"}</b> · Theme: <b>{form.theme}</b> ·
              Language: <b>{form.language === "bn" ? "Bangla" : "English"}</b> ·
              Admin: <b>{form.adminEmail || "-"}</b>
            </p>
          </>
        )}

        {error && <p className="font-medium text-red-600">{error}</p>}

        <div className="flex justify-between pt-2">
          <button
            className="btn-outline"
            disabled={step === 0 || busy}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button className="btn" onClick={() => setStep(step + 1)}>
              Continue
            </button>
          ) : (
            <button className="btn" disabled={busy} onClick={finish}>
              {busy ? "Setting up..." : "Finish setup"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
