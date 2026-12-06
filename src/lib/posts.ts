import { getPayload } from "payload";
import configPromise from "@payload-config";
import type { PostStatus, PostType } from "@/collections/Posts";

export interface PostAuthorRef {
  id: string | number;
  name: string;
  slug: string | null;
}

export interface PostItem {
  id: string | number;
  type: PostType;
  title: string;
  slug: string;
  body: string;
  status: PostStatus;
  publishedAt: string | null;
  author: PostAuthorRef | null;
}

function toAuthorRef(value: unknown): PostAuthorRef | null {
  if (!value) return null;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return {
      id: record.id as string | number,
      name: typeof record.name === "string" ? record.name : "Редакция годекана",
      slug: typeof record.slug === "string" ? record.slug : null,
    };
  }
  return {
    id: value as string | number,
    name: "Редакция годекана",
    slug: null,
  };
}

function toPostItem(doc: Record<string, unknown>): PostItem {
  return {
    id: doc.id as string | number,
    type: (typeof doc.type === "string" ? doc.type : "blog") as PostType,
    title: typeof doc.title === "string" ? doc.title : "Без заголовка",
    slug: typeof doc.slug === "string" ? doc.slug : String(doc.id ?? ""),
    body: typeof doc.body === "string" ? doc.body : "",
    status: (typeof doc.status === "string" ? doc.status : "draft") as PostStatus,
    publishedAt:
      typeof doc.publishedAt === "string"
        ? doc.publishedAt
        : typeof doc.createdAt === "string"
          ? doc.createdAt
          : null,
    author: toAuthorRef(doc.author),
  };
}

/**
 * Fetches published posts of a given type ("blog", "news", or "guide").
 * Returns an unavailable flag instead of throwing when the database is offline.
 */
export async function listPublishedPosts(type: PostType): Promise<{
  posts: PostItem[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "posts",
      where: {
        and: [
          { type: { equals: type } },
          { status: { equals: "published" } },
        ],
      },
      limit: 50,
      sort: "-publishedAt",
      depth: 1,
      overrideAccess: false,
    });

    return {
      posts: result.docs.map((doc) =>
        toPostItem(doc as unknown as Record<string, unknown>),
      ),
      unavailable: false,
    };
  } catch (error) {
    console.error(`[posts] Failed to list "${type}" posts from Payload:`, error);
    return { posts: [], unavailable: true };
  }
}

export function formatPostDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
