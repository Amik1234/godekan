import fs from "node:fs/promises";
import path from "node:path";
import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";

const MEDIA_DIR = path.resolve(process.cwd(), "media");

async function resolveBookFile(id: string) {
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
      : safeName.toLowerCase().endsWith(".pdf")
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  return { filePath, size: stat.size, mimeType, filename: safeName };
}

function buildHeaders(
  file: { size: number; mimeType: string; filename: string },
  download: boolean,
) {
  const disposition = download ? "attachment" : "inline";
  return {
    "Content-Type": file.mimeType,
    "Content-Length": String(file.size),
    "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const file = await resolveBookFile(id);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new NextResponse(null, {
    status: 200,
    headers: buildHeaders(file, download),
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const file = await resolveBookFile(id);
  if (!file) {
    return NextResponse.json({ error: "Файл книги не найден." }, { status: 404 });
  }

  const download = new URL(request.url).searchParams.get("download") === "1";
  const buffer = await fs.readFile(file.filePath);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: buildHeaders(file, download),
  });
}
