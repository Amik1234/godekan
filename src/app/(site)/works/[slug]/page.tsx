import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { GENRE_LABELS } from "@/collections/Works";
import {
  WorkInteractions,
  type WorkCommentItem,
} from "@/components/WorkInteractions";
import { WorkReader } from "@/components/WorkReader";
import { BookmarkButton } from "@/components/BookmarkButton";
import { OrnamentDivider } from "@/components/OrnamentDivider";
import { ShareWorkButton } from "@/components/ShareWorkButton";
import { canModerateComment, getUserRole } from "@/lib/access/roles";
import { LANGUAGE_LABELS } from "@/lib/languages";
import { estimateReadingTimeMinutes } from "@/lib/readerPrefs";
import {
  MOUNTAIN_REACTIONS,
  isMountainReactionKey,
  type MountainReactionKey,
} from "@/lib/reactions";
import { findPublishedWorkBySlug, listPublishedWorks } from "@/lib/works";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface WorkPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: WorkPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { work } = await findPublishedWorkBySlug(slug);

  if (!work) {
    return {
      title: "Произведение | Бумажный годекан",
    };
  }

  const description = [
    LANGUAGE_LABELS[work.language] ?? work.language,
    GENRE_LABELS[work.genre] ?? work.genre,
    work.author?.name,
  ]
    .filter(Boolean)
    .join(" · ");

  const ogCoverUrl = work.coverUrl
    ? work.coverUrl.startsWith("/api/covers/")
      ? `${work.coverUrl}?preview=1`
      : work.coverUrl
    : null;

  return {
    title: `${work.title} | Бумажный годекан`,
    description,
    openGraph: {
      title: work.title,
      description,
      url: `/works/${work.slug}`,
      siteName: "Бумажный годекан",
      type: "article",
      ...(ogCoverUrl
        ? {
            images: [
              {
                url: ogCoverUrl,
                type: "image/jpeg",
                width: 600,
                height: 894,
                alt: work.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogCoverUrl ? "summary_large_image" : "summary",
      title: work.title,
      description,
      ...(ogCoverUrl ? { images: [ogCoverUrl] } : {}),
    },
  };
}

function extractId(value: unknown): string | number | null {
  if (typeof value === "string" || typeof value === "number") return value;
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" || typeof id === "number") return id;
  }
  return null;
}

export default async function WorkPage({ params }: WorkPageProps) {
  const { slug } = await params;
  const { work, unavailable } = await findPublishedWorkBySlug(slug);

  if (unavailable) {
    return (
      <main>
        <p style={{ marginBottom: "1rem" }}>
          <Link href="/works" className="godekan-meta">
            ← Ко всем публикациям
          </Link>
        </p>
        <section className="godekan-card">
          <p style={{ margin: 0 }}>
            Произведение временно недоступно: не удалось подключиться к базе данных.
          </p>
        </section>
      </main>
    );
  }

  if (!work) {
    notFound();
  }

  const initialCounts = Object.fromEntries(
    MOUNTAIN_REACTIONS.map((reaction) => [reaction.key, 0]),
  ) as Record<MountainReactionKey, number>;
  let initialUserReactions: MountainReactionKey[] = [];
  let initialComments: WorkCommentItem[] = [];
  let isAuthenticated = false;
  let canHideComments = false;
  let canDeleteComments = false;

  try {
    const payload = await getPayload({ config: configPromise });
    const reqHeaders = await headers();
    const { user } = await payload.auth({ headers: reqHeaders });

    isAuthenticated = Boolean(user);
    const role = getUserRole(user);
    const isWorkAuthor = Boolean(
      user && work.author && String(work.author.id) === String(user.id),
    );

    if (role) {
      canHideComments = canModerateComment(role, isWorkAuthor, "hide");
      canDeleteComments = canModerateComment(role, isWorkAuthor, "delete");
    }

    const [reactionsResult, commentsResult] = await Promise.all([
      payload.find({
        collection: "reactions",
        where: { work: { equals: work.id } },
        limit: 1000,
        depth: 0,
        overrideAccess: false,
        user: user ?? undefined,
      }),
      payload.find({
        collection: "comments",
        where: { work: { equals: work.id } },
        sort: "createdAt",
        limit: 200,
        depth: 1,
        overrideAccess: false,
        user: user ?? undefined,
      }),
    ]);

    const userReactionSet = new Set<MountainReactionKey>();
    for (const doc of reactionsResult.docs) {
      const record = doc as unknown as Record<string, unknown>;
      const key = record.reactionKey;
      if (isMountainReactionKey(key)) {
        initialCounts[key] += 1;
        const reactionUserId = extractId(record.user);
        if (user && reactionUserId !== null && String(reactionUserId) === String(user.id)) {
          userReactionSet.add(key);
        }
      }
    }
    initialUserReactions = Array.from(userReactionSet);

    initialComments = commentsResult.docs.map((doc) => {
      const record = doc as unknown as Record<string, unknown>;
      const authorVal = record.author;
      const authorObj =
        authorVal && typeof authorVal === "object"
          ? (authorVal as Record<string, unknown>)
          : null;

      return {
        id: record.id as string | number,
        body: typeof record.body === "string" ? record.body : "",
        parentId: extractId(record.parent),
        isHidden: Boolean(record.isHidden),
        createdAt:
          typeof record.createdAt === "string"
            ? record.createdAt
            : new Date().toISOString(),
        author: {
          id: authorObj ? extractId(authorObj) : extractId(authorVal),
          name:
            authorObj && typeof authorObj.name === "string"
              ? authorObj.name
              : "Участник годекана",
          slug:
            authorObj && typeof authorObj.slug === "string"
              ? authorObj.slug
              : null,
        },
      };
    });
  } catch (error) {
    console.error("[works/slug] Failed to load interactions:", error);
  }

  const readingMinutes = estimateReadingTimeMinutes(work.body);
  let otherWorks: Awaited<ReturnType<typeof listPublishedWorks>>["works"] = [];
  if (work.author?.id) {
    const { works: authorWorks } = await listPublishedWorks({
      authorId: work.author.id,
    });
    otherWorks = authorWorks
      .filter((item) => String(item.id) !== String(work.id))
      .slice(0, 3);
  }

  return (
    <main>
      <p style={{ marginBottom: "1.25rem" }}>
        <Link href="/works" className="godekan-meta">
          ← Ко всем публикациям
        </Link>
      </p>

      <article
        className="godekan-card"
        style={{
          padding: "1.75rem",
          borderTop: "3px solid var(--accent-indigo)",
        }}
      >
        <header style={{ marginBottom: "1.5rem", display: "flex", gap: "1.25rem", alignItems: "flex-start", flexWrap: "wrap" }}>
          {work.coverUrl && (
            <img
              src={work.coverUrl}
              alt={`Обложка: ${work.title}`}
              style={{
                width: "140px",
                aspectRatio: "2 / 3",
                objectFit: "cover",
                borderRadius: "8px",
                border: "1px solid var(--border-stone)",
                boxShadow: "0 8px 22px rgba(0, 0, 0, 0.16)",
                flexShrink: 0,
              }}
            />
          )}
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
          <h1 className="godekan-h1" style={{ margin: "0 0 0.5rem" }}>
            {work.title}
          </h1>
          <div className="godekan-meta" style={{ fontSize: "0.95rem" }}>
            <span>{LANGUAGE_LABELS[work.language] ?? work.language}</span>
            {" · "}
            <span>{GENRE_LABELS[work.genre] ?? work.genre}</span>
            {" · "}
            <span>~{readingMinutes} мин чтения</span>
            {work.author && (
              <>
                {" · "}
                {work.author.slug ? (
                  <Link href={`/people/${work.author.slug}`}>
                    {work.author.name}
                  </Link>
                ) : (
                  <span>{work.author.name}</span>
                )}
              </>
            )}
          </div>
          {work.originalWork && (
            <p className="godekan-meta" style={{ margin: "0.5rem 0 0", fontSize: "0.9rem" }}>
              Перевод произведения:{" "}
              {work.originalWork.slug ? (
                <Link href={`/works/${work.originalWork.slug}`}>
                  {work.originalWork.title}
                </Link>
              ) : (
                <span>{work.originalWork.title}</span>
              )}
            </p>
          )}
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginTop: "0.9rem",
            }}
          >
            <BookmarkButton
              slug={work.slug}
              title={work.title}
              authorName={work.author?.name ?? null}
              language={work.language}
              genre={work.genre}
            />
            <ShareWorkButton title={work.title} />
            <a
              href={`/api/works/${work.slug}/export?format=txt`}
              className="godekan-btn"
            >
              Скачать TXT
            </a>
            <a
              href={`/api/works/${work.slug}/export?format=html`}
              target="_blank"
              rel="noopener noreferrer"
              className="godekan-btn"
            >
              Версия для печати / PDF
            </a>
          </div>
          </div>
        </header>

        <WorkReader
          body={work.body}
          originalWork={
            work.originalWork?.body
              ? { title: work.originalWork.title, body: work.originalWork.body }
              : null
          }
          sourceFile={work.sourceFile}
        />
      </article>

      <WorkInteractions
        workId={work.id}
        initialCounts={initialCounts}
        initialUserReactions={initialUserReactions}
        initialComments={initialComments}
        isAuthenticated={isAuthenticated}
        canHideComments={canHideComments}
        canDeleteComments={canDeleteComments}
      />

      {otherWorks.length > 0 && (
        <>
          <div style={{ marginTop: "2rem" }}>
            <OrnamentDivider />
          </div>
          <section
            className="godekan-card"
            style={{ marginTop: "1rem" }}
            aria-labelledby="author-other-works"
          >
          <h2 id="author-other-works" style={{ marginBottom: "0.75rem" }}>
            Другие произведения автора
          </h2>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "0.75rem",
            }}
          >
            {otherWorks.map((item) => (
              <li
                key={item.id}
                style={{
                  borderBottom: "1px solid var(--border-stone)",
                  paddingBottom: "0.65rem",
                }}
              >
                <Link href={`/works/${item.slug}`} className="godekan-link">
                  <strong>{item.title}</strong>
                </Link>
                <p
                  className="godekan-muted"
                  style={{ margin: "0.2rem 0 0", fontSize: "0.88rem" }}
                >
                  {LANGUAGE_LABELS[item.language] ?? item.language} ·{" "}
                  {GENRE_LABELS[item.genre] ?? item.genre}
                </p>
              </li>
            ))}
          </ul>
        </section>
        </>
      )}
    </main>
  );
}
