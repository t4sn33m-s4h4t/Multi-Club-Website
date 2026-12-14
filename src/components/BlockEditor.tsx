"use client";

import { useEffect, useRef, useState } from "react";
import {
  BLOCK_TYPES,
  emptyBlock,
  parseBlocks,
  type Block,
  type BlockType,
} from "@/lib/blocks";

interface MediaChoice {
  id: string;
  url: string;
  filename: string;
  altText: string;
  mimeType: string;
}

/**
 * Client block editor. Controlled component:
 *   <BlockEditor value={blocks} onChange={setBlocks} onAutosave={...} />
 * `value` may be a Block[] or the stored JSON string. `onAutosave`
 * fires (debounced) after edits when provided; the editor page also
 * runs its own 20s autosave timer.
 */
export default function BlockEditor({
  value,
  onChange,
  onAutosave,
}: {
  value: Block[] | string;
  onChange: (blocks: Block[]) => void;
  onAutosave?: (blocks: Block[]) => void;
}) {
  const blocks = parseBlocks(value as Block[]);
  const [addType, setAddType] = useState<BlockType>("paragraph");
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    },
    []
  );

  function emit(next: Block[]) {
    onChange(next);
    if (onAutosave) {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(() => onAutosave(next), 4000);
    }
  }

  function update(id: string, patch: Partial<Block>) {
    emit(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    emit(next);
  }

  function duplicate(index: number) {
    const copy: Block = JSON.parse(JSON.stringify(blocks[index]));
    copy.id = emptyBlock(copy.type).id;
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    emit(next);
  }

  function insertAfter(index: number) {
    const next = [...blocks];
    next.splice(index + 1, 0, emptyBlock(addType));
    emit(next);
  }

  function pickMedia(block: Block, item: MediaChoice) {
    if (block.type === "gallery") {
      update(block.id, {
        images: [...(block.images || []), { url: item.url, alt: item.altText, caption: "" }],
      });
    } else {
      update(block.id, { url: item.url, alt: block.alt || item.altText });
    }
    setPickerFor(null);
  }

  return (
    <div className="space-y-4">
      {blocks.length === 0 && (
        <p className="card p-4 text-sm" style={{ color: "var(--color-muted)" }}>
          No blocks yet. Add one below, or just write in the plain text box and
          leave blocks empty. Shortcodes like [events], [notices], [sponsors],
          [countdown date=2026-12-31] and [form slug=join] work inside
          paragraph text.
        </p>
      )}

      {blocks.map((block, index) => (
        <div key={block.id} className="card p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span
              className="rounded px-2 py-0.5 text-xs font-bold text-white"
              style={{ background: "var(--color-primary)" }}
            >
              {BLOCK_TYPES.find((b) => b.type === block.type)?.label || block.type}
            </span>
            <span className="flex-1" />
            <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => move(index, -1)} disabled={index === 0}>
              Up
            </button>
            <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => move(index, 1)} disabled={index === blocks.length - 1}>
              Down
            </button>
            <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => duplicate(index)}>
              Duplicate
            </button>
            <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => insertAfter(index)}>
              Insert below
            </button>
            <button
              type="button"
              className="btn-outline px-2 py-1 text-xs"
              onClick={() => emit(blocks.filter((b) => b.id !== block.id))}
            >
              Delete
            </button>
          </div>

          <BlockFields
            block={block}
            update={(patch) => update(block.id, patch)}
            openPicker={() => setPickerFor(block.id)}
          />

          {pickerFor === block.id && (
            <MediaPicker
              onPick={(item) => pickMedia(block, item)}
              onClose={() => setPickerFor(null)}
            />
          )}
        </div>
      ))}

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-48 flex-1">
          <label className="label">Add block</label>
          <select
            className="input"
            value={addType}
            onChange={(e) => setAddType(e.target.value as BlockType)}
          >
            {BLOCK_TYPES.map((b) => (
              <option key={b.type} value={b.type}>
                {b.label} - {b.hint}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn" onClick={() => emit([...blocks, emptyBlock(addType)])}>
          Add block
        </button>
      </div>
    </div>
  );
}

function BlockFields({
  block,
  update,
  openPicker,
}: {
  block: Block;
  update: (patch: Partial<Block>) => void;
  openPicker: () => void;
}) {
  const text = (
    key: keyof Block,
    label: string,
    rows = 0,
    placeholder = ""
  ) => (
    <div>
      <label className="label">{label}</label>
      {rows > 0 ? (
        <textarea
          className="input"
          rows={rows}
          placeholder={placeholder}
          value={String(block[key] ?? "")}
          onChange={(e) => update({ [key]: e.target.value } as Partial<Block>)}
        />
      ) : (
        <input
          className="input"
          placeholder={placeholder}
          value={String(block[key] ?? "")}
          onChange={(e) => update({ [key]: e.target.value } as Partial<Block>)}
        />
      )}
    </div>
  );

  switch (block.type) {
    case "heading":
      return (
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          {text("text", "Heading text")}
          <div>
            <label className="label">Level</label>
            <select
              className="input"
              value={block.level || 2}
              onChange={(e) => update({ level: Number(e.target.value) })}
            >
              <option value={2}>Heading 2</option>
              <option value={3}>Heading 3</option>
              <option value={4}>Heading 4</option>
            </select>
          </div>
        </div>
      );
    case "paragraph":
      return text("text", "Paragraph (shortcodes allowed)", 4, "Write here. Try [events] or [notices].");
    case "image":
      return (
        <div className="space-y-3">
          {block.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={block.url} alt={block.alt || ""} className="max-h-48 rounded-lg object-cover" />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {text("url", "Image URL")}
            {text("alt", "Alt text")}
            {text("caption", "Caption")}
            <div className="flex items-end">
              <button type="button" className="btn-outline" onClick={openPicker}>
                Choose from media library
              </button>
            </div>
          </div>
        </div>
      );
    case "gallery": {
      const images = block.images || [];
      return (
        <div className="space-y-3">
          {images.map((img, i) => (
            <div key={i} className="grid items-end gap-3 sm:grid-cols-[90px_1fr_1fr_auto]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt || ""} className="h-16 w-24 rounded object-cover" />
              <input
                className="input"
                placeholder="Image URL"
                value={img.url}
                onChange={(e) =>
                  update({ images: images.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })
                }
              />
              <input
                className="input"
                placeholder="Caption"
                value={img.caption || ""}
                onChange={(e) =>
                  update({ images: images.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) })
                }
              />
              <button
                type="button"
                className="btn-outline px-2 py-1 text-xs"
                onClick={() => update({ images: images.filter((_, j) => j !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={openPicker}>
              Add from media library
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => update({ images: [...images, { url: "", alt: "", caption: "" }] })}
            >
              Add by URL
            </button>
          </div>
        </div>
      );
    }
    case "button":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {text("label", "Button label")}
          {text("href", "Link", 0, "/events or https://...")}
        </div>
      );
    case "columns": {
      const columns = block.columns || [];
      return (
        <div className="space-y-3">
          <div className={`grid gap-3 ${columns.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {columns.map((col, i) => (
              <div key={i} className="space-y-2">
                <input
                  className="input"
                  placeholder={`Column ${i + 1} title`}
                  value={col.title || ""}
                  onChange={(e) =>
                    update({ columns: columns.map((c, j) => (j === i ? { ...c, title: e.target.value } : c)) })
                  }
                />
                <textarea
                  className="input"
                  rows={4}
                  placeholder="Column text"
                  value={col.text || ""}
                  onChange={(e) =>
                    update({ columns: columns.map((c, j) => (j === i ? { ...c, text: e.target.value } : c)) })
                  }
                />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-outline px-2 py-1 text-xs"
              disabled={columns.length >= 4}
              onClick={() => update({ columns: [...columns, { title: "", text: "" }] })}
            >
              Add column
            </button>
            <button
              type="button"
              className="btn-outline px-2 py-1 text-xs"
              disabled={columns.length <= 1}
              onClick={() => update({ columns: columns.slice(0, -1) })}
            >
              Remove column
            </button>
          </div>
        </div>
      );
    }
    case "quote":
      return (
        <div className="space-y-3">
          {text("text", "Quote", 3)}
          {text("cite", "Source / author")}
        </div>
      );
    case "list":
      return (
        <div className="space-y-3">
          <div>
            <label className="label">Items, one per line</label>
            <textarea
              className="input"
              rows={5}
              value={(block.items || []).join("\n")}
              onChange={(e) => update({ items: e.target.value.split("\n") })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(block.ordered)}
              onChange={(e) => update({ ordered: e.target.checked })}
            />
            Numbered list
          </label>
        </div>
      );
    case "embed":
      return (
        <div className="space-y-3">
          {text("url", "YouTube or Google Maps link", 0, "https://www.youtube.com/watch?v=...")}
          {text("caption", "Caption (optional)")}
          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
            Only YouTube and Google Maps embeds are shown on the site.
          </p>
        </div>
      );
    case "divider":
      return (
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          A horizontal line. Nothing to edit.
        </p>
      );
    case "countdown":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {text("text", "Title")}
          <div>
            <label className="label">Target date</label>
            <input
              type="datetime-local"
              className="input"
              value={(block.date || "").slice(0, 16)}
              onChange={(e) => update({ date: e.target.value })}
            />
          </div>
        </div>
      );
    case "sponsorStrip":
    case "eventList":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {text("text", "Section title")}
          <div>
            <label className="label">Maximum items</label>
            <input
              type="number"
              min={1}
              max={24}
              className="input"
              value={block.limit || 6}
              onChange={(e) => update({ limit: Number(e.target.value) || 6 })}
            />
          </div>
          <p className="text-xs sm:col-span-2" style={{ color: "var(--color-muted)" }}>
            Live content. Shows nothing while the matching module is off.
          </p>
        </div>
      );
    case "formEmbed":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {text("slug", "Form slug", 0, "Slug from Admin > Custom Forms")}
          {text("label", "Button label")}
        </div>
      );
    case "html":
      return (
        <div className="space-y-2">
          {text("html", "HTML", 6, "<p>Your markup</p>")}
          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
            Scripts, frames and inline event handlers are removed when shown.
          </p>
        </div>
      );
    default:
      return null;
  }
}

function MediaPicker({
  onPick,
  onClose,
}: {
  onPick: (item: MediaChoice) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<MediaChoice[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("Loading media...");

  async function load(q: string) {
    const res = await fetch(`/api/admin/media?q=${encodeURIComponent(q)}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setItems(data.items || []);
      setMessage(data.items?.length ? "" : "No media found. Upload from Admin > Media.");
    } else {
      setMessage(data.error || "Could not load media.");
    }
  }

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function upload(file: File) {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      onPick({
        id: data.mediaId || "",
        url: data.url,
        filename: file.name,
        altText: "",
        mimeType: file.type,
      });
    } else {
      setMessage(data.error || "Upload failed.");
    }
  }

  return (
    <div className="mt-3 rounded-lg border p-3" style={{ borderColor: "var(--color-line)" }}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input max-w-xs"
          placeholder="Search media"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(query)}
        />
        <button type="button" className="btn-outline" onClick={() => load(query)}>
          Search
        </button>
        <label className="btn-outline cursor-pointer">
          Upload new
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
        <button type="button" className="btn-outline" onClick={onClose}>
          Close
        </button>
      </div>
      {message && <p className="mt-2 text-sm">{message}</p>}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {items
          .filter((item) => item.mimeType.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg)$/i.test(item.url))
          .map((item) => (
            <button key={item.id || item.url} type="button" onClick={() => onPick(item)} title={item.filename}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt={item.altText} className="h-20 w-full rounded object-cover" />
            </button>
          ))}
      </div>
    </div>
  );
}
