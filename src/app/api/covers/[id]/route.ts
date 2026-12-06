import fs from "node:fs/promises";
import path from "node:path";
import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";

const MEDIA_DIR = path.resolve(process.cwd(), "media");

async function resolveCoverFile(id: string) {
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

  const mimeType =
    typeof doc.mimeType === "string" && doc.mimeType
      ? doc.mimeType
      : "image/jpeg";

  return { filePath, size: stat.size, mimeType };
}

export async function HEAD(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const file = await resolveCoverFile(id);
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
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const file = await resolveCoverFile(id);
  if (!file) {
    return NextResponse.json({ error: "Обложка не найдена." }, { status: 404 });
  }

  const buffer = await fs.readFile(file.filePath);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
