import { getPayload, type Where } from "payload";
import configPromise from "@payload-config";
import type { WorkGenre, WorkStatus } from "@/collections/Works";
import type { LanguageSlug } from "@/lib/languages";

export interface WorkAuthorRef {
  id: string | number;
  name: string;
  slug: string | null;
}

export interface OriginalWorkRef {
  id: string | number;
  title: string;
  slug: string | null;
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
    };
  }
  return null;
}

function toWorkItem(doc: Record<string, unknown>): WorkItem {
  return {
    id: doc.id as string | number,
    title: typeof doc.title === "string" ? doc.title : "Без названия",
    slug: typeof doc.slug === "string" ? doc.slug : String(doc.id ?? ""),
    body: typeof doc.body === "string" ? doc.body : "",
    genre: (typeof doc.genre === "string" ? doc.genre : "prose") as WorkGenre,
    language: (typeof doc.language === "string"
      ? doc.language
      : "russian") as LanguageSlug,
    status: (typeof doc.status === "string"
      ? doc.status
      : "draft") as WorkStatus,
    author: toAuthorRef(doc.author),
    originalWork: toOriginalWorkRef(doc.originalWork),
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

    return {
      works: result.docs.map((doc) =>
        toWorkItem(doc as unknown as Record<string, unknown>),
      ),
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
