"use client";

import { useCallback, useEffect, useState } from "react";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  altText: string;
  caption: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

function isImage(item: MediaItem) {
  return item.mimeType.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(item.url);
}

function sizeLabel(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [message, setMessage] = useState("Loading...");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<MediaItem | null>(null);

  const load = useCallback(async (q: string, t: string) => {
    const res = await fetch(
      `/api/admin/media?q=${encodeURIComponent(q)}&type=${encodeURIComponent(t)}`
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setItems(data.items || []);
      setMessage(data.items?.length ? "" : "No media yet. Upload your first file above.");
    } else {
      setMessage(data.error || "Could not load the media library.");
    }
  }, []);

  useEffect(() => {
    load("", "");
  }, [load]);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMessage(`${file.name}: ${data.error || "upload failed"}`);
    }
    setBusy(false);
    load(query, type);
  }

  async function saveMeta(item: MediaItem) {
    const res = await fetch("/api/admin/media", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, altText: item.altText, caption: item.caption, filename: item.filename }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Saved." : data.error || "Save failed.");
    if (res.ok) load(query, type);
  }

  async function remove(item: MediaItem) {
    let res = await fetch(`/api/admin/media?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
    let data = await res.json().catch(() => ({}));
    if (res.status === 409 && data.needsConfirm) {
      const ok = window.confirm(
        `This file is used in: ${(data.usages || []).join(", ")}.\n\n${data.error}\n\nDelete the library record anyway?`
      );
      if (!ok) return;
      res = await fetch(`/api/admin/media?id=${encodeURIComponent(item.id)}&confirm=1`, { method: "DELETE" });
      data = await res.json().catch(() => ({}));
    }
    if (res.ok) {
      setSelected(null);
      setMessage("Deleted from the media library.");
      load(query, type);
    } else {
      setMessage(data.error || "Delete failed.");
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Media Library</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Images and documents up to 16 MB. Files are stored on Cloudinary when
        configured, otherwise on this server. Everything uploaded here can be
        picked from the block editor.
      </p>

      <div className="card mt-5 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">Upload files</label>
          <input
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
            disabled={busy}
            onChange={(e) => upload(e.target.files)}
          />
        </div>
        <div className="min-w-48 flex-1">
          <label className="label">Search</label>
          <input
            className="input"
            placeholder="Filename, alt text or caption"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(query, type)}
          />
        </div>
        <div>
          <label className="label">Type</label>
          <select
            className="input"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              load(query, e.target.value);
            }}
          >
            <option value="">All</option>
            <option value="image">Images</option>
            <option value="document">Documents</option>
          </select>
        </div>
        <button className="btn" onClick={() => load(query, type)}>
          Search
        </button>
      </div>

      {busy && <p className="mt-3 text-sm font-medium">Uploading...</p>}
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="card overflow-hidden text-left"
            onClick={() => setSelected({ ...item })}
          >
            {isImage(item) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.url} alt={item.altText} className="h-36 w-full object-cover" />
            ) : (
              <div className="flex h-36 items-center justify-center text-4xl" aria-hidden>
                {item.url.toLowerCase().includes(".pdf") ? "PDF" : "DOC"}
              </div>
            )}
            <div className="p-3">
              <p className="truncate text-sm font-semibold">{item.filename || item.url}</p>
              <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                {[sizeLabel(item.sizeBytes), item.uploadedBy].filter(Boolean).join(" · ")}
              </p>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <div className="card mt-6 space-y-3 p-5">
          <h2 className="font-bold">Attachment details</h2>
          {isImage(selected) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selected.url} alt={selected.altText} className="max-h-64 rounded-lg object-cover" />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">File URL</label>
              <input className="input" readOnly value={selected.url} onFocus={(e) => e.target.select()} />
            </div>
            <div>
              <label className="label">Filename</label>
              <input
                className="input"
                value={selected.filename}
                onChange={(e) => setSelected({ ...selected, filename: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Alt text</label>
              <input
                className="input"
                value={selected.altText}
                onChange={(e) => setSelected({ ...selected, altText: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Caption</label>
              <input
                className="input"
                value={selected.caption}
                onChange={(e) => setSelected({ ...selected, caption: e.target.value })}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => saveMeta(selected)}>
              Save details
            </button>
            <button
              className="btn-outline"
              onClick={() => navigator.clipboard?.writeText(selected.url)}
            >
              Copy URL
            </button>
            <a className="btn-outline" href={selected.url} target="_blank" rel="noreferrer">
              Open file
            </a>
            <button className="btn-outline" onClick={() => remove(selected)}>
              Delete
            </button>
            <button className="btn-outline" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
