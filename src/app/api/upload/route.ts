import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity, randomToken } from "@/lib/util";

/**
 * File upload for the media library and admin image fields.
 * Accepts images and documents (PDF, Office, text, CSV, ZIP) up to
 * 16 MB. Stores on Cloudinary when configured, else in
 * public/uploads for local development. Every upload is recorded as
 * a MediaItem so it appears in Admin > Media.
 * Capability: manage_content. Returns { ok, url, via, mediaId, item }.
 */
const MAX_BYTES = 16 * 1024 * 1024;
const ALLOWED_EXT = new Set([
  "png", "jpg", "jpeg", "gif", "webp", "svg", "avif",
  "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
  "txt", "csv", "zip",
]);

export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_content");
  if (!session) return response;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  if (!file) return jsonError("File required.");
  if (file.size > MAX_BYTES) return jsonError("File too large (max 16 MB).");
  const ext = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const isImage = file.type.startsWith("image/");
  if (!isImage && !ALLOWED_EXT.has(ext))
    return jsonError("Only images and documents (PDF, Office, text, CSV, ZIP) are allowed.");

  const s = await getSettings();
  const cloudName = s.cloudinaryName || process.env.CLOUDINARY_CLOUD_NAME || "";
  const apiKey = s.cloudinaryKey || process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = s.cloudinarySecret || process.env.CLOUDINARY_API_SECRET || "";

  let url: string;
  let via: string;
  if (cloudName && apiKey && apiSecret) {
    const { v2: cloudinary } = await import("cloudinary");
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
    const buffer = Buffer.from(await file.arrayBuffer());
    url = await new Promise<string>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "multi-club-website", resource_type: isImage ? "image" : "auto" },
          (err, result) => (err || !result ? reject(err) : resolve(result.secure_url))
        )
        .end(buffer);
    });
    via = "cloudinary";
  } else {
    // Local fallback for development. On serverless hosting this folder
    // is temporary, so clubs should configure Cloudinary in settings.
    const name = `${Date.now()}-${randomToken(6)}.${ext || "bin"}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
    url = `/uploads/${name}`;
    via = "local";
  }

  const altText = String(form?.get("altText") || "");
  const caption = String(form?.get("caption") || "");
  const item = await db.mediaItem
    .create({
      data: {
        url,
        filename: file.name,
        altText,
        caption,
        mimeType: file.type || "",
        sizeBytes: file.size,
        uploadedBy: session.name,
      },
    })
    .catch(() => null);
  await logActivity(session, "media.upload", file.name);
  return Response.json({ ok: true, url, via, mediaId: item?.id || "", item });
}
