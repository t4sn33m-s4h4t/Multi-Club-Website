import { getSettings } from "@/lib/settings";
import {
  parseBlocks,
  safeEmbedUrl,
  safeHref,
  sanitizeHtml,
  type Block,
} from "@/lib/blocks";
import {
  CountdownShortcode,
  EventsShortcode,
  FormShortcode,
  SponsorsShortcode,
  TextWithShortcodes,
} from "@/lib/shortcodes";

/**
 * Server component that renders block-editor content. When the block
 * list is empty it falls back to plain body text split into
 * paragraphs. Shortcodes inside paragraph text and body text are
 * expanded; module toggles are respected inside each shortcode.
 *
 * Usage: <BlockRenderer blocks={post.blocks} body={post.bodyEn} />
 */
export default async function BlockRenderer({
  blocks,
  body,
}: {
  blocks: string | Block[];
  body?: string;
}) {
  const list = parseBlocks(blocks);
  const settings = await getSettings();

  if (list.length === 0) {
    if (!body?.trim()) return null;
    const paragraphs = body.split(/\n{2,}/).filter((p) => p.trim());
    return (
      <div className="prose-club">
        {paragraphs.map((paragraph, i) => (
          <TextWithShortcodes key={i} text={paragraph} settings={settings} />
        ))}
      </div>
    );
  }

  return (
    <div className="prose-club">
      {list.map((block) => (
        <BlockView key={block.id} block={block} settings={settings} />
      ))}
    </div>
  );
}

async function BlockView({
  block,
  settings,
}: {
  block: Block;
  settings: Awaited<ReturnType<typeof getSettings>>;
}) {
  switch (block.type) {
    case "heading": {
      const level = Math.min(4, Math.max(2, block.level || 2));
      const cls =
        level === 2 ? "mb-3 mt-8 text-2xl font-bold" : level === 3 ? "mb-2 mt-6 text-xl font-bold" : "mb-2 mt-5 text-lg font-bold";
      if (level === 2) return <h2 className={cls}>{block.text}</h2>;
      if (level === 3) return <h3 className={cls}>{block.text}</h3>;
      return <h4 className={cls}>{block.text}</h4>;
    }
    case "paragraph":
      if (!block.text?.trim()) return null;
      return <TextWithShortcodes text={block.text} settings={settings} />;
    case "image":
      if (!block.url) return null;
      return (
        <figure className="my-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={block.url} alt={block.alt || ""} className="w-full rounded-xl object-cover" />
          {block.caption && (
            <figcaption className="mt-2 text-center text-sm" style={{ color: "var(--color-muted)" }}>
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    case "gallery": {
      const images = (block.images || []).filter((img) => img.url);
      if (images.length === 0) return null;
      return (
        <div className="my-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, i) => (
            <figure key={i} className="card overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt || ""} className="h-40 w-full object-cover" />
              {img.caption && <figcaption className="p-2 text-xs">{img.caption}</figcaption>}
            </figure>
          ))}
        </div>
      );
    }
    case "button":
      return (
        <p className="my-4">
          <a href={safeHref(block.href)} className="btn">
            {block.label || block.text || "Open"}
          </a>
        </p>
      );
    case "columns": {
      const columns = (block.columns || []).filter((c) => c.title || c.text);
      if (columns.length === 0) return null;
      const cols =
        columns.length >= 4
          ? "sm:grid-cols-2 lg:grid-cols-4"
          : columns.length === 3
            ? "sm:grid-cols-3"
            : "sm:grid-cols-2";
      return (
        <div className={`my-5 grid gap-4 ${cols}`}>
          {columns.map((col, i) => (
            <div key={i} className="card p-5">
              {col.title && <p className="mb-2 font-bold">{col.title}</p>}
              {col.text && <p className="text-sm leading-relaxed">{col.text}</p>}
            </div>
          ))}
        </div>
      );
    }
    case "quote":
      return (
        <blockquote
          className="my-5 border-l-4 py-1 pl-4 italic"
          style={{ borderColor: "var(--color-accent)" }}
        >
          <p className="text-lg">{block.text}</p>
          {block.cite && (
            <cite className="mt-1 block text-sm not-italic" style={{ color: "var(--color-muted)" }}>
              {block.cite}
            </cite>
          )}
        </blockquote>
      );
    case "list": {
      const items = (block.items || []).filter((item) => item.trim());
      if (items.length === 0) return null;
      const cls = "my-4 space-y-1 pl-6 leading-relaxed";
      return block.ordered ? (
        <ol className={`${cls} list-decimal`}>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      ) : (
        <ul className={`${cls} list-disc`}>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    }
    case "embed": {
      const src = safeEmbedUrl(block.url);
      if (!src) return null;
      return (
        <div className="my-5 aspect-video w-full overflow-hidden rounded-xl">
          <iframe
            src={src}
            title={block.caption || "Embedded content"}
            className="h-full w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }
    case "divider":
      return <hr className="my-8" style={{ borderColor: "var(--color-line)" }} />;
    case "countdown":
      return <CountdownShortcode title={block.text} date={block.date} />;
    case "sponsorStrip":
      return (
        <SponsorsShortcode
          attrs={{ title: block.text || "", limit: String(block.limit || 12) }}
          settings={settings}
        />
      );
    case "eventList":
      return (
        <EventsShortcode
          attrs={{ title: block.text || "", limit: String(block.limit || 6) }}
          settings={settings}
        />
      );
    case "formEmbed":
      return <FormShortcode slug={block.slug} label={block.label} settings={settings} />;
    case "html": {
      const clean = sanitizeHtml(block.html);
      if (!clean.trim()) return null;
      return <div className="my-4" dangerouslySetInnerHTML={{ __html: clean }} />;
    }
    default:
      return null;
  }
}
