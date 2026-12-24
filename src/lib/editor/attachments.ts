"use client";

/**
 * Assets the user attaches to an AI request. Everything ends up as a public image URL an email
 * can show. Videos can't play in email, so a video becomes a poster image (a frame or the
 * video's thumbnail, with a play button) that links to the video.
 */
import { upload } from "@vercel/blob/client";
import { signedOutRedirect } from "@/lib/auth/client";

export type AttachmentKind = "image" | "video" | "file";

export interface Attachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  /** Local preview for the chip. */
  preview: string | null;
  status: "uploading" | "ready" | "error";
  error?: string;
  /** Public image URL to put in the email (the image, or the video's poster). */
  url?: string;
  /** For videos: where the poster links to. */
  link?: string;
  width?: number;
  height?: number;
  /** For files: the extension shown on the chip, and the text of plain-text files. */
  ext?: string;
  text?: string;
}

/** What the AI receives for each ready attachment. */
export interface AttachmentRef {
  kind: AttachmentKind;
  name: string;
  /** Image or poster URL; for a PDF, the PDF's URL; null for a text file. */
  url: string | null;
  link: string | null;
  width: number | null;
  height: number | null;
  /** Contents of a plain-text file. */
  text: string | null;
}

export const toRef = (a: Attachment): AttachmentRef => ({
  kind: a.kind, name: a.name, url: a.url ?? null, link: a.link ?? null, width: a.width ?? null, height: a.height ?? null, text: a.text ?? null,
});

// ---------- documents ----------

const TEXT_EXT = ["txt", "md", "markdown", "csv", "tsv", "json", "html", "htm", "xml", "yaml", "yml"];
const CONVERT: Record<string, string> = {
  doc: "Save Word files as PDF first", docx: "Save Word files as PDF first", pages: "Export as PDF first",
  ppt: "Save slides as PDF first", pptx: "Save slides as PDF first", key: "Export as PDF first",
  xls: "Save spreadsheets as CSV or PDF first", xlsx: "Save spreadsheets as CSV or PDF first", numbers: "Export as CSV first",
};
export const MAX_TEXT_CHARS = 60_000;

export const extOf = (name: string) => (name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();

/** Which kind of attachment a file is, or why it can't be used. */
export function classify(f: File): AttachmentKind | { error: string } {
  if (f.type.startsWith("image/")) return "image";
  if (f.type.startsWith("video/")) return "video";
  const ext = extOf(f.name);
  if (f.type === "application/pdf" || ext === "pdf") return "file";
  if (f.type.startsWith("text/") || TEXT_EXT.includes(ext) || f.type === "application/json") return "file";
  return { error: CONVERT[ext] ?? "This file type isn't supported" };
}

/** A document for the AI to read: PDFs are uploaded (Claude reads them from the URL); text files are read here. */
export async function readFile(f: File): Promise<{ url?: string; text?: string }> {
  const pdf = f.type === "application/pdf" || extOf(f.name) === "pdf";
  if (pdf) {
    if (f.size > 30 * 1024 * 1024) throw new Error("PDFs must be 30 MB or smaller");
    const r = await upload(`files/${f.name}`, f, { access: "public", handleUploadUrl: "/api/upload/client", contentType: "application/pdf" });
    return { url: r.url };
  }
  if (f.size > 2 * 1024 * 1024) throw new Error("Text files must be 2 MB or smaller");
  const text = await f.text();
  return { text: text.length > MAX_TEXT_CHARS ? text.slice(0, MAX_TEXT_CHARS) + "\n…[truncated]" : text };
}

const MAX_W = 1200; // emails are 600px wide; 2x for sharp screens

export const VIDEO_LINK = /^https?:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com|loom\.com|m\.youtube\.com)\/\S+$/i;

async function postImage(blob: Blob, name: string): Promise<string> {
  const fd = new FormData();
  fd.append("file", new File([blob], name, { type: blob.type }));
  const r = await fetch("/api/upload", { method: "POST", body: fd });
  if (signedOutRedirect(r)) throw new Error("Your session ended. Please sign in again.");
  const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!r.ok || !j.url) throw new Error(j.error ?? "Upload failed");
  return j.url;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error("Couldn't read that image"));
    im.src = src;
  });
}

function canvasBlob(c: HTMLCanvasElement, type = "image/jpeg"): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't process the image"))), type, 0.86));
}

/** Upload an image, scaled down to email size first (GIFs are kept as they are). */
export async function uploadImage(file: File): Promise<{ url: string; width: number; height: number }> {
  const src = URL.createObjectURL(file);
  try {
    const im = await loadImage(src);
    const w = im.naturalWidth, h = im.naturalHeight;
    if (file.type === "image/gif") {
      if (file.size > 2 * 1024 * 1024) throw new Error("GIFs must be 2 MB or smaller");
      return { url: await postImage(file, file.name), width: w, height: h };
    }
    if (w <= MAX_W && file.size <= 1.5 * 1024 * 1024) return { url: await postImage(file, file.name), width: w, height: h };
    const scale = Math.min(1, MAX_W / w);
    const c = document.createElement("canvas");
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
    const png = file.type === "image/png";
    const blob = await canvasBlob(c, png ? "image/png" : "image/jpeg");
    // A large PNG photo can still be too big: fall back to JPEG.
    const out = blob.size > 1.8 * 1024 * 1024 ? await canvasBlob(c, "image/jpeg") : blob;
    return { url: await postImage(out, file.name.replace(/\.\w+$/, out.type === "image/png" ? ".png" : ".jpg")), width: c.width, height: c.height };
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Draw a 16:9 poster: the frame (cover-fit) or a brand gradient, a soft shade, and a play button. */
function drawPoster(source: CanvasImageSource | null, sw: number, sh: number, color: string, title?: string | null): HTMLCanvasElement {
  const W = 1200, H = 675;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  if (source && sw && sh) {
    const s = Math.max(W / sw, H / sh);
    g.drawImage(source, (W - sw * s) / 2, (H - sh * s) / 2, sw * s, sh * s);
    g.fillStyle = "rgba(0,0,0,0.18)";
    g.fillRect(0, 0, W, H);
  } else {
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "#0F172A");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    if (title) {
      g.fillStyle = "rgba(255,255,255,0.92)";
      g.font = "600 44px Inter, system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText(title.length > 48 ? title.slice(0, 46) + "…" : title, W / 2, H / 2 + 150);
    }
  }
  // Play button
  const r = 64;
  g.shadowColor = "rgba(0,0,0,0.35)";
  g.shadowBlur = 30;
  g.beginPath();
  g.arc(W / 2, H / 2, r, 0, Math.PI * 2);
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.fill();
  g.shadowBlur = 0;
  g.beginPath();
  g.moveTo(W / 2 - 18, H / 2 - 28);
  g.lineTo(W / 2 + 30, H / 2);
  g.lineTo(W / 2 - 18, H / 2 + 28);
  g.closePath();
  g.fillStyle = "#111827";
  g.fill();
  return c;
}

/** A video file: upload it, grab a frame for the poster. */
export async function uploadVideo(file: File, brandColor: string): Promise<{ url: string; link: string; preview: string }> {
  if (file.size > 100 * 1024 * 1024) throw new Error("Videos must be 100 MB or smaller");
  const src = URL.createObjectURL(file);
  const frame = await new Promise<HTMLVideoElement>((res, rej) => {
    const v = document.createElement("video");
    v.muted = true;
    v.preload = "auto";
    v.playsInline = true;
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
    v.onseeked = () => res(v);
    v.onerror = () => rej(new Error("Couldn't read that video (try MP4)"));
    v.src = src;
  });
  const poster = drawPoster(frame, frame.videoWidth, frame.videoHeight, brandColor);
  URL.revokeObjectURL(src);
  const [blobRes, posterUrl] = await Promise.all([
    upload(`videos/${file.name}`, file, { access: "public", handleUploadUrl: "/api/upload/client", contentType: file.type }),
    canvasBlob(poster).then((b) => postImage(b, "video-poster.jpg")),
  ]);
  return { url: posterUrl, link: blobRes.url, preview: poster.toDataURL("image/jpeg", 0.6) };
}

/** A video link (YouTube, Vimeo, Loom, or any page): poster from its thumbnail, linking to the page. */
export async function videoFromLink(url: string, brandColor: string): Promise<{ url: string; link: string; preview: string; title: string | null }> {
  const r = await fetch(`/api/video-info?url=${encodeURIComponent(url)}`);
  const info = (await r.json().catch(() => ({}))) as { title?: string | null; thumbnail?: string | null; provider?: string | null; error?: string };
  if (!r.ok) throw new Error(info.error ?? "Couldn't read that link");
  let im: HTMLImageElement | null = null;
  if (info.thumbnail) im = await loadImage(info.thumbnail).catch(() => null);
  const poster = drawPoster(im, im?.naturalWidth ?? 0, im?.naturalHeight ?? 0, brandColor, info.title ?? "Watch the video");
  const posterUrl = await postImage(await canvasBlob(poster), "video-poster.jpg");
  return { url: posterUrl, link: url, preview: poster.toDataURL("image/jpeg", 0.6), title: info.title ?? null };
}

// ---------- section backgrounds ----------

/** Average luminance (0–1) of an image or video frame, sampled small. */
function brightness(src: CanvasImageSource, w: number, h: number): number {
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = Math.max(1, Math.round((24 * h) / w));
  const g = c.getContext("2d")!;
  g.drawImage(src, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += (0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!) / 255;
  return sum / (d.length / 4);
}

/**
 * A section background from an image or video file. Videos can't play in email, so a still
 * frame is used. Returns the image URL and a starting overlay: dark for most images (light
 * text on top), light for very bright ones.
 */
export async function uploadBackground(file: File): Promise<{ url: string; bgColor: string; bgDim: number; fromVideo: boolean }> {
  const video = file.type.startsWith("video/");
  if (!video && !file.type.startsWith("image/")) throw new Error("Use an image (PNG, JPG, GIF) or a video");
  const src = URL.createObjectURL(file);
  try {
    let lum: number;
    let url: string;
    if (video) {
      const v = await new Promise<HTMLVideoElement>((res, rej) => {
        const el = document.createElement("video");
        el.muted = true;
        el.preload = "auto";
        el.playsInline = true;
        el.onloadedmetadata = () => { el.currentTime = Math.min(1, (el.duration || 2) / 3); };
        el.onseeked = () => res(el);
        el.onerror = () => rej(new Error("Couldn't read that video (try MP4)"));
        el.src = src;
      });
      const c = document.createElement("canvas");
      const scale = Math.min(1, MAX_W / v.videoWidth);
      c.width = Math.round(v.videoWidth * scale);
      c.height = Math.round(v.videoHeight * scale);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      lum = brightness(c, c.width, c.height);
      url = await postImage(await canvasBlob(c), "background.jpg");
    } else {
      const im = await loadImage(src);
      lum = brightness(im, im.naturalWidth, im.naturalHeight);
      url = (await uploadImage(file)).url;
    }
    const light = lum > 0.78;
    return { url, bgColor: light ? "#FFFFFF" : "#000000", bgDim: light ? 0.35 : 0.45, fromVideo: video };
  } finally {
    URL.revokeObjectURL(src);
  }
}
