import fs from "node:fs/promises";
import path from "node:path";
import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import sharp from "sharp";

const MEDIA_DIR = path.resolve(process.cwd(), "media");

async function resolveCoverFile(id: string, isPreview: boolean) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const payload = await getPayload({ config });
  const doc = (await payload
    .findByID({
      collection: "media",
      id: numericId,
      overrideAccess: true,
    })
    .catch(() => null)) as unknown as Record<string, unknown> | null;

  if (!doc || typeof doc.filename !== "string" || !doc.filename) {
    return null;
  }

  const safeName = path.basename(doc.filename);
  const filePath = path.join(MEDIA_DIR, safeName);
  const stat = await fs.stat(filePath).catch(() => null);
  if (!stat || !stat.isFile()) {
    return null;
  }

  if (isPreview) {
    const raw = await fs.readFile(filePath);
    const buffer = await sharp(raw)
      .resize({ width: 600, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return { buffer, size: buffer.byteLength, mimeType: "image/jpeg" };
  }

  const mimeType =
    typeof doc.mimeType === "string" && doc.mimeType
      ? doc.mimeType
      : "image/jpeg";

  return { filePath, size: stat.size, mimeType };
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const isPreview = new URL(request.url).searchParams.get("preview") === "1";
  const file = await resolveCoverFile(id, isPreview);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const isPreview = new URL(request.url).searchParams.get("preview") === "1";
  const file = await resolveCoverFile(id, isPreview);
  if (!file) {
    return NextResponse.json({ error: "Обложка не найдена." }, { status: 404 });
  }

  const buffer = "buffer" in file && file.buffer ? file.buffer : await fs.readFile(file.filePath);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
