"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import VersionNotice from "@/components/VersionNotice";

interface Health {
  version: string;
  databaseOk: boolean;
  counts: Record<string, number>;
  email: { configured: boolean; host: string; from: string };
  storage: { cloudinaryConfigured: boolean };
  modules: { on: number; off: number; total: number };
  site: { url: string; https: boolean };
  api: { enabled: boolean; keySet: boolean };
}

function Row({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <span className="min-w-48 font-semibold">{label}</span>
      <span className="flex-1 text-sm">{value}</span>
      {ok !== undefined && (
        <span
          className="rounded px-2 py-0.5 text-xs font-bold text-white"
          style={{ background: ok ? "#16a34a" : "#d97706" }}
        >
          {ok ? "Good" : "Check"}
        </span>
      )}
    </div>
  );
}

export default function HealthPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [message, setMessage] = useState("Checking site health...");
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/health")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (r.ok) {
          setHealth(data);
          setMessage("");
        } else setMessage(data.error || "Could not check site health.");
      })
      .catch(() => setMessage("Could not check site health."));
  }, []);

  async function emailTest() {
    setBusy(true);
    const res = await fetch("/api/admin/health/email-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testTo ? { to: testTo } : {}),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMessage(data.message || data.error || "Email test finished.");
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Site Health</h1>
      <VersionNotice />
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      {health && (
        <div className="mt-6 space-y-6">
          <section className="card p-5">
            <h2 className="font-bold">Status</h2>
            <div className="mt-2 divide-y" style={{ borderColor: "var(--color-line)" }}>
              <Row label="Template version" value={health.version} />
              <Row
                label="Database"
                value={health.databaseOk ? "Connected" : "Connection failed"}
                ok={health.databaseOk}
              />
              <Row
                label="Site URL"
                value={health.site.url}
                ok={health.site.https || health.site.url.includes("localhost")}
              />
              <Row
                label="HTTPS"
                value={
                  health.site.https
                    ? "Enabled"
                    : "Not detected. Set NEXT_PUBLIC_SITE_URL to your https address in production."
                }
                ok={health.site.https || health.site.url.includes("localhost")}
              />
              <Row
                label="Email (SMTP)"
                value={
                  health.email.configured
                    ? `Configured (${health.email.host}, from ${health.email.from || "default"})`
                    : "Not configured. Emails print to the server console only."
                }
                ok={health.email.configured}
              />
              <Row
                label="File storage"
                value={
                  health.storage.cloudinaryConfigured
                    ? "Cloudinary configured. Uploads survive redeploys."
                    : "Local folder. Fine for development; configure Cloudinary before going live."
                }
                ok={health.storage.cloudinaryConfigured}
              />
              <Row
                label="Modules"
                value={`${health.modules.on} active, ${health.modules.off} inactive, of ${health.modules.total}`}
              />
              <Row
                label="Public REST API"
                value={
                  health.api.enabled
                    ? health.api.keySet
                      ? "Enabled, API key required"
                      : "Enabled, no API key set"
                    : "Disabled"
                }
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/admin/modules" className="btn-outline">
                Manage modules
              </Link>
              <Link href="/admin/settings" className="btn-outline">
                Open settings
              </Link>
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="btn-outline">
                View sitemap
              </a>
              <a href="/robots.txt" target="_blank" rel="noreferrer" className="btn-outline">
                View robots.txt
              </a>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-bold">Content counts</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(health.counts).map(([key, value]) => (
                <div key={key} className="rounded-lg p-3" style={{ background: "var(--color-line)" }}>
                  <p className="text-2xl font-bold">{value}</p>
                  <p className="text-xs capitalize" style={{ color: "var(--color-muted)" }}>
                    {key.replace(/([A-Z])/g, " $1")}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-bold">Test email</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
              Sends a test message. Leave the address empty to send it to
              yourself.
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1">
                <label className="label">Send to</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                />
              </div>
              <button className="btn" disabled={busy} onClick={emailTest}>
                {busy ? "Sending..." : "Send test email"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
