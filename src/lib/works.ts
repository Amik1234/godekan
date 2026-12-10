import { getPayload, type Where } from "payload";
import configPromise from "@payload-config";
import type { WorkGenre, WorkStatus } from "@/collections/Works";
import type { LanguageSlug } from "@/lib/languages";
import { parseWorkChapters } from "@/lib/readerPrefs";

export interface WorkAuthorRef {
  id: string | number;
  name: string;
  slug: string | null;
}

export interface OriginalWorkRef {
  id: string | number;
  title: string;
  slug: string | null;
  body?: string;
}

export interface WorkSourceFileRef {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  kind: "pdf" | "docx";
}

export interface WorkItem {
  id: string | number;
  title: string;
  slug: string;
  body: string;
  genre: WorkGenre;
  language: LanguageSlug;
  status: WorkStatus;
  author: WorkAuthorRef | null;
  originalWork: OriginalWorkRef | null;
  coverUrl: string | null;
  sourceFile: WorkSourceFileRef | null;
  chapterCount: number;
  reactionCount: number;
  commentCount: number;
}

function toAuthorRef(value: unknown): WorkAuthorRef | null {
  if (!value) return null;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return {
      id: record.id as string | number,
      name: typeof record.name === "string" ? record.name : "Неизвестный автор",
      slug: typeof record.slug === "string" ? record.slug : null,
    };
  }
  return {
    id: value as string | number,
    name: "Неизвестный автор",
    slug: null,
  };
}

function toOriginalWorkRef(value: unknown): OriginalWorkRef | null {
  if (!value) return null;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return {
      id: record.id as string | number,
      title: typeof record.title === "string" ? record.title : "Оригинал",
      slug: typeof record.slug === "string" ? record.slug : null,
      body: typeof record.body === "string" ? record.body : undefined,
    };
  }
  return null;
}

function toCoverUrl(value: unknown): string | null {
  if (value && typeof value === "object") {
    const record = value as { id?: unknown; url?: unknown };
    if (typeof record.id === "number" || typeof record.id === "string") {
      return `/api/covers/${record.id}`;
    }
    if (typeof record.url === "string" && record.url.trim()) {
      return record.url;
    }
  }
  return null;
}

function toSourceFileRef(value: unknown): WorkSourceFileRef | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const id = record.id !== undefined && record.id !== null ? String(record.id) : "";
  if (!id) return null;
  const filename =
    typeof record.filename === "string" && record.filename
      ? record.filename
      : `book-${id}`;
  const mimeType =
    typeof record.mimeType === "string" && record.mimeType
      ? record.mimeType
      : filename.toLowerCase().endsWith(".pdf")
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const kind: "pdf" | "docx" =
    mimeType.toLowerCase().includes("pdf") || filename.toLowerCase().endsWith(".pdf")
      ? "pdf"
      : "docx";
  return {
    id,
    url: `/api/book-files/${id}`,
    filename,
    mimeType,
    kind,
  };
}

function toWorkItem(doc: Record<string, unknown>): WorkItem {
  const body = typeof doc.body === "string" ? doc.body : "";
  return {
    id: doc.id as string | number,
    title: typeof doc.title === "string" ? doc.title : "Без названия",
    slug: typeof doc.slug === "string" ? doc.slug : String(doc.id ?? ""),
    body,
    genre: (typeof doc.genre === "string" ? doc.genre : "prose") as WorkGenre,
    language: (typeof doc.language === "string"
      ? doc.language
      : "russian") as LanguageSlug,
    status: (typeof doc.status === "string"
      ? doc.status
      : "draft") as WorkStatus,
    author: toAuthorRef(doc.author),
    originalWork: toOriginalWorkRef(doc.originalWork),
    coverUrl: toCoverUrl(doc.coverImage),
    sourceFile: toSourceFileRef(doc.sourceFile),
    chapterCount: parseWorkChapters(body).length,
    reactionCount: 0,
    commentCount: 0,
  };
}

/**
 * Fetches published works, optionally filtered by language and genre.
 * Returns an unavailable flag instead of throwing when the database is offline.
 */
export async function listPublishedWorks(filters?: {
  language?: string;
  genre?: string;
  authorId?: string | number;
}): Promise<{
  works: WorkItem[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const conditions: Where[] = [{ status: { equals: "published" } }];

    if (filters?.language) {
      conditions.push({ language: { equals: filters.language } });
    }
    if (filters?.genre) {
      conditions.push({ genre: { equals: filters.genre } });
    }
    if (filters?.authorId !== undefined) {
      conditions.push({ author: { equals: filters.authorId } });
    }

    const result = await payload.find({
      collection: "works",
      where: conditions.length === 1 ? conditions[0] : { and: conditions },
      limit: 50,
      sort: "-createdAt",
      depth: 1,
      overrideAccess: false,
    });

    const items = result.docs.map((doc) =>
      toWorkItem(doc as unknown as Record<string, unknown>),
    );
    const workIds = items.map((w) => w.id);

    if (workIds.length > 0) {
      const [reactionsRes, commentsRes] = await Promise.all([
        payload.find({
          collection: "reactions",
          where: { work: { in: workIds } },
          limit: 2000,
          depth: 0,
          overrideAccess: false,
        }),
        payload.find({
          collection: "comments",
          where: { work: { in: workIds } },
          limit: 2000,
          depth: 0,
          overrideAccess: false,
        }),
      ]);

      const reactionCounts = new Map<string, number>();
      for (const r of reactionsRes.docs) {
        const rec = r as unknown as Record<string, unknown>;
        const wid =
          rec.work && typeof rec.work === "object" && "id" in rec.work
            ? String((rec.work as { id: unknown }).id)
            : String(rec.work ?? "");
        if (wid) reactionCounts.set(wid, (reactionCounts.get(wid) ?? 0) + 1);
      }

      const commentCounts = new Map<string, number>();
      for (const c of commentsRes.docs) {
        const rec = c as unknown as Record<string, unknown>;
        const wid =
          rec.work && typeof rec.work === "object" && "id" in rec.work
            ? String((rec.work as { id: unknown }).id)
            : String(rec.work ?? "");
        if (wid) commentCounts.set(wid, (commentCounts.get(wid) ?? 0) + 1);
      }

      for (const item of items) {
        const key = String(item.id);
        item.reactionCount = reactionCounts.get(key) ?? 0;
        item.commentCount = commentCounts.get(key) ?? 0;
      }
    }

    return {
      works: items,
      unavailable: false,
    };
  } catch (error) {
    console.error("[works] Failed to list works from Payload:", error);
    return { works: [], unavailable: true };
  }
}

/**
 * Fetches a single published work by slug.
 * Returns an unavailable flag instead of throwing when the database is offline.
 */
export async function findPublishedWorkBySlug(slug: string): Promise<{
  work: WorkItem | null;
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "works",
      where: {
        and: [
          { slug: { equals: slug } },
          { status: { equals: "published" } },
        ],
      },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    });

    const doc = result.docs[0];
    if (!doc) {
      return { work: null, unavailable: false };
    }

    return {
      work: toWorkItem(doc as unknown as Record<string, unknown>),
      unavailable: false,
    };
  } catch (error) {
    console.error(`[works] Failed to find work by slug "${slug}":`, error);
    return { work: null, unavailable: true };
  }
}
