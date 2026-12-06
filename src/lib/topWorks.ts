import { getPayload, type Where } from "payload";
import configPromise from "@payload-config";
import type { WorkGenre } from "@/collections/Works";
import type { LanguageSlug } from "@/lib/languages";
import { computeTopScore, type TopPeriod } from "@/lib/topRanking";

export interface TopWorkItem {
  id: string | number;
  title: string;
  slug: string;
  genre: WorkGenre;
  language: LanguageSlug;
  authorName: string;
  authorSlug: string | null;
  reactionsCount: number;
  commentsCount: number;
  score: number;
}

function extractRelationId(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" || typeof id === "number") {
      return String(id);
    }
  }
  return null;
}

async function findAllDocs(
  payload: Awaited<ReturnType<typeof getPayload>>,
  params: {
    collection: "works" | "reactions" | "comments";
    where: Where;
    limit: number;
    depth: number;
    sort?: string;
  },
): Promise<Array<Record<string, unknown>>> {
  const allDocs: Array<Record<string, unknown>> = [];
  let page = 1;

  while (true) {
    const result = (await payload.find({
      collection: params.collection,
      where: params.where,
      limit: params.limit,
      page,
      sort: params.sort,
      depth: params.depth,
      overrideAccess: false,
    })) as unknown as {
      docs: Array<Record<string, unknown>>;
      hasNextPage?: boolean;
      nextPage?: number | null;
    };

    for (const doc of result.docs) {
      allDocs.push(doc);
    }

    if (!result.hasNextPage || !result.nextPage) {
      break;
    }
    page = result.nextPage;
  }

  return allDocs;
}

/**
 * Fetches all published works matching the optional language filter,
 * paginates through all matching reactions and visible comments,
 * and ranks them using computeTopScore for the requested period.
 */
export async function listTopWorks(options: {
  period: TopPeriod;
  language?: LanguageSlug;
}): Promise<{
  items: TopWorkItem[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const conditions: Where[] = [{ status: { equals: "published" } }];
    if (options.language) {
      conditions.push({ language: { equals: options.language } });
    }

    const worksDocs = await findAllDocs(payload, {
      collection: "works",
      where: conditions.length === 1 ? conditions[0] : { and: conditions },
      limit: 100,
      sort: "-createdAt",
      depth: 1,
    });

    if (worksDocs.length === 0) {
      return { items: [], unavailable: false };
    }

    const workIds = worksDocs.map((doc) => doc.id as string | number);

    const [reactionDocs, commentDocs] = await Promise.all([
      findAllDocs(payload, {
        collection: "reactions",
        where: { work: { in: workIds } },
        limit: 500,
        depth: 0,
      }),
      findAllDocs(payload, {
        collection: "comments",
        where: {
          and: [
            { work: { in: workIds } },
            { isHidden: { not_equals: true } },
          ],
        },
        limit: 500,
        depth: 0,
      }),
    ]);

    const reactionCounts = new Map<string, number>();
    for (const reaction of reactionDocs) {
      const workId = extractRelationId(reaction.work);
      if (workId) {
        reactionCounts.set(workId, (reactionCounts.get(workId) ?? 0) + 1);
      }
    }

    const commentCounts = new Map<string, number>();
    for (const comment of commentDocs) {
      const workId = extractRelationId(comment.work);
      if (workId) {
        commentCounts.set(workId, (commentCounts.get(workId) ?? 0) + 1);
      }
    }

    const nowMs = Date.now();
    const ranked: TopWorkItem[] = worksDocs.map((record) => {
      const idStr = String(record.id);
      const reactionsCount = reactionCounts.get(idStr) ?? 0;
      const commentsCount = commentCounts.get(idStr) ?? 0;

      const createdAtMs =
        typeof record.createdAt === "string"
          ? new Date(record.createdAt).getTime()
          : nowMs;
      const ageDays = Number.isFinite(createdAtMs)
        ? Math.max(0, (nowMs - createdAtMs) / (1000 * 60 * 60 * 24))
        : 0;

      const authorObj =
        record.author && typeof record.author === "object"
          ? (record.author as Record<string, unknown>)
          : null;

      return {
        id: record.id as string | number,
        title: typeof record.title === "string" ? record.title : "Без названия",
        slug: typeof record.slug === "string" ? record.slug : idStr,
        genre: (typeof record.genre === "string"
          ? record.genre
          : "prose") as WorkGenre,
        language: (typeof record.language === "string"
          ? record.language
          : "russian") as LanguageSlug,
        authorName:
          authorObj && typeof authorObj.name === "string"
            ? authorObj.name
            : "Неизвестный автор",
        authorSlug:
          authorObj && typeof authorObj.slug === "string"
            ? authorObj.slug
            : null,
        reactionsCount,
        commentsCount,
        score: computeTopScore(
          { reactions: reactionsCount, comments: commentsCount, ageDays },
          options.period,
        ),
      };
    });

    ranked.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (
        b.reactionsCount + b.commentsCount - (a.reactionsCount + a.commentsCount)
      );
    });

    return { items: ranked, unavailable: false };
  } catch (error) {
    console.error("[topWorks] Failed to compute TOP works from Payload:", error);
    return { items: [], unavailable: true };
  }
}
