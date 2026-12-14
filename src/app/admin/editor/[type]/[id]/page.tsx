"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import BlockEditor from "@/components/BlockEditor";
import { parseBlocks, type Block } from "@/lib/blocks";

interface Revision {
  id: string;
  title: string;
  authorName: string;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  page: "Page",
  blogPost: "Blog Post",
  magazineArticle: "Magazine Article",
};

export default function EditorPage() {
  const params = useParams<{ type: string; id: string }>();
  const router = useRouter();
  const type = String(params.type || "");
  const id = String(params.id || "new");
  const isNew = id === "new";

  const [title, setTitle] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [slug, setSlug] = useState("");
  const [body, setBody] = useState("");
  const [bodyBn, setBodyBn] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [visibility, setVisibility] = useState("public");
  const [status, setStatus] = useState("draft");
  const [publishAt, setPublishAt] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [issueId, setIssueId] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [message, setMessage] = useState(isNew ? "" : "Loading...");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const stateRef = useRef({ title, body, blocks });
  stateRef.current = { title, body, blocks };

  const load = useCallback(async () => {
    if (isNew) {
      const fromQuery = new URLSearchParams(window.location.search).get("issueId");
      if (fromQuery) setIssueId(fromQuery);
      return;
    }
    const res = await fetch(`/api/admin/editor/${type}?id=${encodeURIComponent(id)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.item) {
      setMessage(data.error || "Could not load this item.");
      return;
    }
    const item = data.item;
    setTitle(item.title || "");
    setTitleBn(item.titleBn || "");
    setSlug(item.slug || "");
    setBody(item.body || "");
    setBodyBn(item.bodyBn || "");
    setBlocks(parseBlocks(item.blocks || "[]"));
    setVisibility(item.visibility || "public");
    setStatus(item.status || "draft");
    setPublishAt(item.publishAt ? String(item.publishAt).slice(0, 16) : "");
    setCoverUrl(item.coverUrl || "");
    setIssueId(item.issueId || "");
    setAuthorName(item.authorName || "");
    setRevisions(data.revisions || []);
    setDirty(false);
    setMessage("");
  }, [type, id, isNew]);

  useEffect(() => {
    load();
  }, [load]);

  const payload = useCallback(
    () => ({
      title,
      titleBn,
      slug,
      body,
      bodyBn,
      blocks: JSON.stringify(blocks),
      visibility,
      status,
      publishAt: status === "scheduled" && publishAt ? new Date(publishAt).toISOString() : null,
      coverUrl,
      issueId,
      authorName,
    }),
    [title, titleBn, slug, body, bodyBn, blocks, visibility, status, publishAt, coverUrl, issueId, authorName]
  );

  // Autosave a draft revision every 20 seconds while editing.
  useEffect(() => {
    if (isNew) return;
    const timer = setInterval(async () => {
      const current = stateRef.current;
      if (!current.title.trim()) return;
      const res = await fetch(`/api/admin/editor/${type}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          autosave: true,
          title: current.title,
          body: current.body,
          blocks: JSON.stringify(current.blocks),
        }),
      }).catch(() => null);
      if (res?.ok) setMessage(`Autosaved draft revision at ${new Date().toLocaleTimeString()}.`);
    }, 20000);
    return () => clearInterval(timer);
  }, [type, id, isNew]);

  async function save() {
    if (!title.trim()) {
      setMessage("Give it a title first.");
      return;
    }
    if (type === "magazineArticle" && !issueId.trim()) {
      setMessage("Magazine articles need an issue. Paste the issue id from Admin > Magazine Issues, or open the editor with ?issueId=...");
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/admin/editor/${type}`, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isNew ? payload() : { id, ...payload() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error || "Save failed.");
      return;
    }
    setDirty(false);
    if (isNew && data.item?.id) {
      router.replace(`/admin/editor/${type}/${data.item.id}`);
      setMessage("Created. You are now editing the saved item.");
    } else {
      setMessage("Saved. A revision snapshot was stored.");
      load();
    }
  }

  async function restore(revision: Revision) {
    if (!window.confirm(`Restore the revision from ${new Date(revision.createdAt).toLocaleString()}? The current version is snapshotted first.`))
      return;
    const res = await fetch("/api/admin/revisions/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: revision.id }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setMessage("Revision restored.");
      load();
    } else {
      setMessage(data.error || "Restore failed.");
    }
  }

  const mark = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setDirty(true);
  };

  if (!TYPE_LABELS[type]) {
    return (
      <div>
        <h1 className="text-3xl font-bold">Editor</h1>
        <p className="mt-2">Unknown editor type. Use page, blogPost or magazineArticle.</p>
      </div>
    );
  }

  const publicHref =
    type === "page" && slug ? `/pages/${slug}` : type === "blogPost" && slug ? `/blog/${slug}` : "";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">
          {isNew ? `New ${TYPE_LABELS[type]}` : `Edit ${TYPE_LABELS[type]}`}
        </h1>
        {publicHref && status === "published" && (
          <Link href={publicHref} className="btn-outline" target="_blank">
            View on site
          </Link>
        )}
        <span className="flex-1" />
        <button className="btn" disabled={busy} onClick={save}>
          {busy ? "Saving..." : status === "published" ? "Publish / Save" : "Save"}
        </button>
      </div>
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}
      {dirty && !isNew && (
        <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>
          Unsaved changes. A draft revision autosaves every 20 seconds; press Save to apply.
        </p>
      )}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <div>
              <label className="label">Title</label>
              <input className="input text-lg font-semibold" value={title} onChange={(e) => mark(setTitle)(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Title (Bangla, optional)</label>
                <input className="input" value={titleBn} onChange={(e) => mark(setTitleBn)(e.target.value)} />
              </div>
              {type !== "magazineArticle" && (
                <div>
                  <label className="label">Slug (URL, blank = from title)</label>
                  <input className="input" value={slug} onChange={(e) => mark(setSlug)(e.target.value)} />
                </div>
              )}
              {type === "blogPost" && (
                <div>
                  <label className="label">Cover image URL</label>
                  <input className="input" value={coverUrl} onChange={(e) => mark(setCoverUrl)(e.target.value)} />
                </div>
              )}
              {type === "magazineArticle" && (
                <>
                  <div>
                    <label className="label">Magazine issue ID</label>
                    <input className="input" value={issueId} onChange={(e) => mark(setIssueId)(e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Author name</label>
                    <input className="input" value={authorName} onChange={(e) => mark(setAuthorName)(e.target.value)} />
                  </div>
                </>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold">Blocks</h2>
            <BlockEditor value={blocks} onChange={mark(setBlocks)} />
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-bold">Plain text fallback</h2>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Shown only when there are no blocks. Blank line = new paragraph.
              Shortcodes work here too: [events], [notices], [gallery],
              [sponsors], [opportunities], [achievements],
              [countdown date=2026-12-31], [form slug=join].
            </p>
            <div>
              <label className="label">Body (English)</label>
              <textarea className="input" rows={8} value={body} onChange={(e) => mark(setBody)(e.target.value)} />
            </div>
            <div>
              <label className="label">Body (Bangla, optional)</label>
              <textarea className="input" rows={5} value={bodyBn} onChange={(e) => mark(setBodyBn)(e.target.value)} />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="font-bold">Publish</h2>
            {type !== "magazineArticle" ? (
              <>
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={status} onChange={(e) => mark(setStatus)(e.target.value)}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                {status === "scheduled" && (
                  <div>
                    <label className="label">Publish at</label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={publishAt}
                      onChange={(e) => mark(setPublishAt)(e.target.value)}
                    />
                    <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>
                      The item becomes visible automatically at this time.
                    </p>
                  </div>
                )}
                <div>
                  <label className="label">Visibility</label>
                  <select className="input" value={visibility} onChange={(e) => mark(setVisibility)(e.target.value)}>
                    <option value="public">Public</option>
                    <option value="members">Members only</option>
                    <option value="admin">Admin only</option>
                  </select>
                </div>
              </>
            ) : (
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                Magazine articles follow their issue&apos;s published switch.
              </p>
            )}
            <button className="btn w-full" disabled={busy} onClick={save}>
              {busy ? "Saving..." : "Save"}
            </button>
          </section>

          <section className="card space-y-3 p-5">
            <h2 className="font-bold">Revisions</h2>
            {isNew && (
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                Revisions appear after the first save.
              </p>
            )}
            {!isNew && revisions.length === 0 && (
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                No revisions yet.
              </p>
            )}
            {revisions.map((revision) => (
              <div key={revision.id} className="flex items-center gap-2 text-sm">
                <span className="flex-1">
                  {new Date(revision.createdAt).toLocaleString()}
                  <span className="block text-xs" style={{ color: "var(--color-muted)" }}>
                    {revision.authorName}
                  </span>
                </span>
                <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => restore(revision)}>
                  Restore
                </button>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
