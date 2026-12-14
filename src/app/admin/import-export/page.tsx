"use client";

import { useState } from "react";

export default function ImportExportPage() {
  const [message, setMessage] = useState("");
  const [created, setCreated] = useState<Record<string, number> | null>(null);
  const [busy, setBusy] = useState(false);

  async function importFile(file: File) {
    setBusy(true);
    setCreated(null);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const res = await fetch("/api/admin/import-export/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCreated(data.created || {});
        setMessage("Import finished. Imported items were added with new ids; nothing existing was overwritten.");
      } else {
        setMessage(data.error || "Import failed.");
      }
    } catch {
      setMessage("That file is not valid JSON. Choose a file exported from this template.");
    }
    setBusy(false);
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Import / Export</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Move club content between sites running this template, or keep a
        content-only copy. Users, registrations, payments and secrets are
        never included. For a full backup use the dashboard backup button.
      </p>
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      <section className="card mt-6 p-5">
        <h2 className="font-bold">Export content</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          Pages, posts, categories, notices, events, segments, gallery, FAQ,
          sponsors, committee, menu, widgets, achievements, documents,
          magazine, opportunities, forms and polls as one JSON file.
        </p>
        <a href="/api/admin/import-export/export" className="btn mt-3">
          Download content JSON
        </a>
      </section>

      <section className="card mt-6 p-5">
        <h2 className="font-bold">Import content</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          Everything is created fresh with new ids and de-duplicated slugs.
          Settings inside the file are ignored, so this site keeps its own
          identity and secrets. Importing the same file twice creates
          duplicates, so check the result after importing.
        </p>
        <div className="mt-3">
          <label className="label">Export file (.json)</label>
          <input
            type="file"
            accept="application/json,.json"
            disabled={busy}
            onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])}
          />
        </div>
        {busy && <p className="mt-2 text-sm font-medium">Importing...</p>}
        {created && (
          <ul className="mt-3 space-y-1 text-sm">
            {Object.entries(created).map(([key, value]) => (
              <li key={key}>
                <b>{value}</b> {key}
              </li>
            ))}
            {Object.keys(created).length === 0 && <li>Nothing was imported.</li>}
          </ul>
        )}
      </section>
    </div>
  );
}
