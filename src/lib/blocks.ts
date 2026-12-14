/**
 * Block editor content model. A page/post/article stores a JSON array
 * of blocks in its `blocks` column. Every block has a stable `id` and
 * a `type`; the remaining fields depend on the type. Unknown fields
 * are ignored by the renderer, so older content keeps working when
 * new block types are added.
 */

export type BlockType =
  | "heading"
  | "paragraph"
  | "image"
  | "gallery"
  | "button"
  | "columns"
  | "quote"
  | "list"
  | "embed"
  | "divider"
  | "countdown"
  | "sponsorStrip"
  | "eventList"
  | "formEmbed"
  | "html";

export interface BlockImage {
  url: string;
  alt?: string;
  caption?: string;
}

export interface BlockColumn {
  title?: string;
  text?: string;
}

export interface Block {
  id: string;
  type: BlockType;
  /** heading / paragraph / quote / button label / countdown title */
  text?: string;
  /** heading level 2-4 */
  level?: number;
  /** image / embed source */
  url?: string;
  alt?: string;
  caption?: string;
  images?: BlockImage[];
  /** button / form target */
  href?: string;
  label?: string;
  columns?: BlockColumn[];
  cite?: string;
  items?: string[];
  ordered?: boolean;
  /** countdown target, ISO date or datetime */
  date?: string;
  /** formEmbed: custom form slug */
  slug?: string;
  /** html block raw markup (sanitized at render time) */
  html?: string;
  /** eventList / sponsorStrip item cap */
  limit?: number;
}

export const BLOCK_TYPES: { type: BlockType; label: string; hint: string }[] = [
  { type: "heading", label: "Heading", hint: "Section title" },
  { type: "paragraph", label: "Paragraph", hint: "Body text, shortcodes allowed" },
  { type: "image", label: "Image", hint: "One picture with caption" },
  { type: "gallery", label: "Gallery", hint: "Grid of pictures" },
  { type: "button", label: "Button", hint: "Link styled as a button" },
  { type: "columns", label: "Columns", hint: "Side-by-side text columns" },
  { type: "quote", label: "Quote", hint: "Pull quote with source" },
  { type: "list", label: "List", hint: "Bulleted or numbered list" },
  { type: "embed", label: "Embed", hint: "YouTube video or Google map" },
  { type: "divider", label: "Divider", hint: "Horizontal rule" },
  { type: "countdown", label: "Countdown", hint: "Days left until a date" },
  { type: "sponsorStrip", label: "Sponsor strip", hint: "Live sponsor logos" },
  { type: "eventList", label: "Event list", hint: "Live upcoming events" },
  { type: "formEmbed", label: "Form", hint: "Link card for a custom form" },
  { type: "html", label: "Custom HTML", hint: "Raw markup, scripts removed" },
];

const KNOWN = new Set<string>(BLOCK_TYPES.map((b) => b.type));

export function newBlockId(): string {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyBlock(type: BlockType): Block {
  const base: Block = { id: newBlockId(), type };
  switch (type) {
    case "heading":
      return { ...base, text: "New heading", level: 2 };
    case "paragraph":
      return { ...base, text: "" };
    case "image":
      return { ...base, url: "", alt: "", caption: "" };
    case "gallery":
      return { ...base, images: [] };
    case "button":
      return { ...base, label: "Click here", href: "/" };
    case "columns":
      return {
        ...base,
        columns: [
          { title: "", text: "" },
          { title: "", text: "" },
        ],
      };
    case "quote":
      return { ...base, text: "", cite: "" };
    case "list":
      return { ...base, items: [""], ordered: false };
    case "embed":
      return { ...base, url: "" };
    case "countdown":
      return { ...base, text: "Counting down", date: "" };
    case "sponsorStrip":
      return { ...base, text: "Our sponsors", limit: 12 };
    case "eventList":
      return { ...base, text: "Upcoming events", limit: 6 };
    case "formEmbed":
      return { ...base, slug: "", label: "Open form" };
    case "html":
      return { ...base, html: "" };
    default:
      return base;
  }
}

/** Parse the stored JSON (or an already-parsed value) into safe blocks. */
export function parseBlocks(raw: string | Block[] | null | undefined): Block[] {
  let value: unknown = raw;
  if (typeof raw === "string") {
    if (!raw.trim()) return [];
    try {
      value = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  const blocks: Block[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const b = item as Record<string, unknown>;
    if (typeof b.type !== "string" || !KNOWN.has(b.type)) continue;
    blocks.push({
      ...(b as unknown as Block),
      id: typeof b.id === "string" && b.id ? b.id : newBlockId(),
      type: b.type as BlockType,
    });
  }
  return blocks;
}

export function serializeBlocks(blocks: Block[]): string {
  return JSON.stringify(blocks);
}

/**
 * Only YouTube and Google Maps embeds are allowed. Returns a safe
 * iframe src, or null when the URL is not an allowed embed.
 */
export function safeEmbedUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const id =
      url.searchParams.get("v") ||
      (url.pathname.startsWith("/embed/") ? url.pathname.split("/")[2] : "") ||
      (url.pathname.startsWith("/shorts/") ? url.pathname.split("/")[2] : "");
    if (id && /^[\w-]{6,20}$/.test(id))
      return `https://www.youtube-nocookie.com/embed/${id}`;
    return null;
  }
  if (host === "youtu.be") {
    const id = url.pathname.split("/")[1] || "";
    if (/^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    return null;
  }
  if (
    (host === "google.com" || host === "maps.google.com") &&
    url.pathname.startsWith("/maps")
  ) {
    // Normalise to the embeddable form.
    if (url.pathname.startsWith("/maps/embed")) return url.toString();
    const q = url.searchParams.get("q") || url.searchParams.get("query") || "";
    if (q) return `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
    return null;
  }
  return null;
}

/**
 * Light sanitizer for admin-authored HTML blocks and widgets. Removes
 * scripts, frames, forms and inline event handlers. It is a safety
 * net, not a full HTML parser: only trusted editors can save blocks.
 */
export function sanitizeHtml(html: string | undefined): string {
  if (!html) return "";
  return html
    .replace(/<\s*(script|iframe|object|embed|form|style|link|meta|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|iframe|object|embed|form|style|link|meta|base)\b[^>]*\/?>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");
}

/** Safe link target: internal paths, http(s), mailto and tel only. */
export function safeHref(raw: string | undefined): string {
  const href = (raw || "").trim();
  if (!href) return "#";
  if (href.startsWith("/") || href.startsWith("#")) return href;
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  return "#";
}

export interface ShortcodeMatch {
  name: string;
  attrs: Record<string, string>;
  raw: string;
  index: number;
}

export const SHORTCODE_NAMES = [
  "events",
  "notices",
  "gallery",
  "countdown",
  "sponsors",
  "form",
  "opportunities",
  "achievements",
] as const;

const SHORTCODE_RE = new RegExp(
  `\\[(${SHORTCODE_NAMES.join("|")})((?:\\s+[\\w-]+=(?:"[^"]*"|'[^']*'|[^\\s\\]]+))*)\\s*\\]`,
  "gi"
);

export function parseShortcodeAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([\w-]+)=(?:"([^"]*)"|'([^']*)'|([^\s\]]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return attrs;
}

/** Split text into plain-text and shortcode segments, in order. */
export function splitShortcodes(
  text: string
): ({ kind: "text"; text: string } | { kind: "shortcode"; match: ShortcodeMatch })[] {
  const parts: ({ kind: "text"; text: string } | { kind: "shortcode"; match: ShortcodeMatch })[] = [];
  let last = 0;
  SHORTCODE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SHORTCODE_RE.exec(text))) {
    if (m.index > last) parts.push({ kind: "text", text: text.slice(last, m.index) });
    parts.push({
      kind: "shortcode",
      match: {
        name: m[1].toLowerCase(),
        attrs: parseShortcodeAttrs(m[2] || ""),
        raw: m[0],
        index: m.index,
      },
    });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ kind: "text", text: text.slice(last) });
  return parts;
}

export function hasShortcode(text: string): boolean {
  SHORTCODE_RE.lastIndex = 0;
  return SHORTCODE_RE.test(text);
}
