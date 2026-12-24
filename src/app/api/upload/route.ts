import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require";

/**
 * Upload a logo or image to Vercel Blob and return its public URL. Emails need images at a
 * public URL (Gmail blocks embedded images), so uploads are stored, not inlined.
 */
const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};
const MAX_BYTES = 2 * 1024 * 1024;

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Image uploads aren't set up on this server yet." }, { status: 503 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: file.type === "image/svg+xml" ? "SVG isn't shown by Gmail or Outlook. Please upload a PNG or JPG." : "Please upload a PNG, JPG, GIF or WebP image." },
      { status: 415 },
    );
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Images must be 2 MB or smaller." }, { status: 413 });

  try {
    const blob = await put(`uploads/image.${ext}`, file, { access: "public", addRandomSuffix: true, contentType: file.type });
    return NextResponse.json({ url: blob.url });
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json({ error: "The upload failed. Please try again." }, { status: 502 });
  }
}
