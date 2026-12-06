import config from "@payload-config";
import { getPayload, type Where } from "payload";
import { LANGUAGE_LABELS, type LanguageSlug } from "@/lib/languages";
import { expandDagestaniVariants, normalizeDagestaniQuery } from "./normalize";

export interface SearchWorkHit {
  id: string;
  title: string;
  slug: string;
  languageLabel: string;
  authorName: string;
  excerpt: string;
}

export interface SearchAuthorHit {
  id: string;
  name: string;
  slug: string;
  aulOrigin: string | null;
  rankTitle: string;
}

export interface SearchPostHit {
  id: string;
  title: string;
  slug: string;
  typeLabel: string;
  excerpt: string;
}

export interface SearchIssueHit {
  id: string;
  title: string;
  slug: string;
  issueNumber: number;
}

export interface SearchCatalogResult {
  query: string;
  works: SearchWorkHit[];
  authors: SearchAuthorHit[];
  posts: SearchPostHit[];
  issues: SearchIssueHit[];
  unavailable: boolean;
}

export async function searchCatalog(params: {
  query: string;
  language?: string;
}): Promise<SearchCatalogResult> {
  const normalized = normalizeDagestaniQuery(params.query);
  const variants = expandDagestaniVariants(normalized);

  if (variants.length === 0) {
    return {
      query: "",
      works: [],
      authors: [],
      posts: [],
      issues: [],
      unavailable: false,
    };
  }

  try {
    const payload = await getPayload({ config });

    const workVariantClauses: Where[] = [];
    for (const variant of variants) {
      workVariantClauses.push(
        { title: { like: variant } },
        { body: { like: variant } },
      );
    }

    const workWhere: Where =
      params.language && params.language in LANGUAGE_LABELS
        ? {
            and: [
              { status: { equals: "published" } },
              { language: { equals: params.language } },
              { or: workVariantClauses },
            ],
          }
        : {
            and: [
              { status: { equals: "published" } },
              { or: workVariantClauses },
            ],
          };

    const userVariantClauses: Where[] = [];
    for (const variant of variants) {
      userVariantClauses.push(
        { name: { like: variant } },
        { bio: { like: variant } },
        { aulOrigin: { like: variant } },
      );
    }

    const postVariantClauses: Where[] = [];
    const issueVariantClauses: Where[] = [];
    for (const variant of variants) {
      postVariantClauses.push(
        { title: { like: variant } },
        { body: { like: variant } },
      );
      issueVariantClauses.push(
        { title: { like: variant } },
        { editorialNote: { like: variant } },
      );
    }

    const [worksRes, usersRes, postsRes, issuesRes] = await Promise.all([
      payload.find({
        collection: "works",
        where: workWhere,
        sort: "-createdAt",
        limit: 30,
        depth: 1,
        overrideAccess: false,
      }),
      payload.find({
        collection: "users",
        where: { or: userVariantClauses },
        limit: 20,
        depth: 0,
        overrideAccess: false,
      }),
      payload.find({
        collection: "posts",
        where: {
          and: [
            { status: { equals: "published" } },
            { or: postVariantClauses },
          ],
        },
        sort: "-publishedAt",
        limit: 20,
        depth: 0,
        overrideAccess: false,
      }),
      payload.find({
        collection: "journal-issues",
        where: {
          and: [
            { status: { equals: "published" } },
            { or: issueVariantClauses },
          ],
        },
        sort: "-issueNumber",
        limit: 10,
        depth: 0,
        overrideAccess: false,
      }),
    ]);

    const works: SearchWorkHit[] = worksRes.docs.map((doc) => {
      const w = doc as unknown as Record<string, unknown>;
      const authorObj =
        w.author && typeof w.author === "object"
          ? (w.author as Record<string, unknown>)
          : null;
      const langSlug = (
        typeof w.language === "string" && w.language in LANGUAGE_LABELS
          ? w.language
          : "russian"
      ) as LanguageSlug;
      const body = typeof w.body === "string" ? w.body.replace(/\s+/g, " ").trim() : "";

      return {
        id: String(w.id ?? ""),
        title: typeof w.title === "string" ? w.title : "",
        slug: typeof w.slug === "string" ? w.slug : "",
        languageLabel: LANGUAGE_LABELS[langSlug],
        authorName:
          authorObj && typeof authorObj.name === "string"
            ? authorObj.name
            : "Автор годекана",
        excerpt: body.length > 160 ? `${body.slice(0, 160).trimEnd()}...` : body,
      };
    });

    const authors: SearchAuthorHit[] = usersRes.docs.map((doc) => {
      const u = doc as unknown as Record<string, unknown>;
      return {
        id: String(u.id ?? ""),
        name: typeof u.name === "string" ? u.name : "Участник",
        slug: typeof u.slug === "string" ? u.slug : "",
        aulOrigin: typeof u.aulOrigin === "string" && u.aulOrigin.trim() ? u.aulOrigin : null,
        rankTitle: typeof u.rankTitle === "string" ? u.rankTitle : "Путник",
      };
    });

    const posts: SearchPostHit[] = postsRes.docs.map((doc) => {
      const p = doc as unknown as Record<string, unknown>;
      const body = typeof p.body === "string" ? p.body.replace(/\s+/g, " ").trim() : "";
      return {
        id: String(p.id ?? ""),
        title: typeof p.title === "string" ? p.title : "",
        slug: typeof p.slug === "string" ? p.slug : "",
        typeLabel: p.type === "news" ? "Новость" : p.type === "guide" ? "Памятка" : "Блог",
        excerpt: body.length > 140 ? `${body.slice(0, 140).trimEnd()}...` : body,
      };
    });

    const issues: SearchIssueHit[] = issuesRes.docs.map((doc) => {
      const i = doc as unknown as Record<string, unknown>;
      return {
        id: String(i.id ?? ""),
        title: typeof i.title === "string" ? i.title : "Выпуск журнала",
        slug: typeof i.slug === "string" ? i.slug : "",
        issueNumber: typeof i.issueNumber === "number" ? i.issueNumber : 1,
      };
    });

    return { query: normalized, works, authors, posts, issues, unavailable: false };
  } catch (error) {
    console.error("Search catalog failed:", error);
    return {
      query: normalized,
      works: [],
      authors: [],
      posts: [],
      issues: [],
      unavailable: true,
    };
  }
}
