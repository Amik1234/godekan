import Link from "next/link";
import { notFound } from "next/navigation";
import { GENRE_LABELS } from "@/collections/Works";
import { ROLE_LABELS } from "@/lib/access/roles";
import { LANGUAGE_LABELS } from "@/lib/languages";
import { findPersonBySlug } from "@/lib/people";
import { listPublishedWorks } from "@/lib/works";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface PersonPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PersonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { person } = await findPersonBySlug(slug);

  if (!person) {
    return {
      title: "Участник | Бумажный годекан",
    };
  }

  const description = person.bio
    ? person.bio.slice(0, 160).trim()
    : [person.rankTitle, person.aulOrigin ? `Аул: ${person.aulOrigin}` : null]
        .filter(Boolean)
        .join(" · ");

  return {
    title: `${person.name} | Бумажный годекан`,
    description,
    openGraph: {
      title: person.name,
      description,
      type: "profile",
    },
  };
}

export default async function PersonProfilePage({ params }: PersonPageProps) {
  const { slug } = await params;
  const { person, unavailable } = await findPersonBySlug(slug);

  if (unavailable) {
    return (
      <main>
        <p style={{ marginBottom: "1rem" }}>
          <Link href="/people" style={{ color: "#5c5146" }}>
            ← Ко всем участникам
          </Link>
        </p>
        <section
          style={{
            padding: "1.25rem",
            border: "1px solid #dfd6c9",
            borderRadius: "8px",
            backgroundColor: "#fffdf9",
          }}
        >
          <p style={{ margin: 0 }}>
            Профиль участника временно недоступен: не удалось подключиться к базе данных.
          </p>
        </section>
      </main>
    );
  }

  if (!person) {
    notFound();
  }

  const { works, unavailable: worksUnavailable } = await listPublishedWorks({
    authorId: person.id,
  });

  return (
    <main>
      <p style={{ marginBottom: "1.5rem" }}>
        <Link href="/people" style={{ color: "#5c5146" }}>
          ← Ко всем участникам
        </Link>
      </p>

      <article
        style={{
          padding: "1.5rem",
          border: "1px solid #dfd6c9",
          borderRadius: "8px",
          backgroundColor: "#fffdf9",
          marginBottom: "2rem",
        }}
      >
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          {person.name}
        </h1>
        <p style={{ margin: "0 0 1rem", color: "#6b5d50" }}>
          <span>{person.rankTitle}</span>
          {" · "}
          <span>{ROLE_LABELS[person.role] ?? person.role}</span>
          {person.aulOrigin ? ` · Аул: ${person.aulOrigin}` : ""}
        </p>

        {person.bio ? (
          <p style={{ margin: 0, whiteSpace: "pre-line" }}>{person.bio}</p>
        ) : (
          <p style={{ margin: 0, color: "#7a6f64" }}>
            Биография пока не заполнена.
          </p>
        )}
      </article>

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Публикации
        </h2>
        {worksUnavailable ? (
          <p style={{ margin: 0, color: "#5c5146" }}>
            Не удалось загрузить список публикаций. Попробуйте обновить страницу позже.
          </p>
        ) : works.length === 0 ? (
          <p style={{ margin: 0, color: "#5c5146" }}>
            Пока нет опубликованных произведений.
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "0.75rem",
            }}
          >
            {works.map((work) => (
              <li
                key={String(work.id)}
                style={{
                  padding: "1rem 1.25rem",
                  border: "1px solid #dfd6c9",
                  borderRadius: "8px",
                  backgroundColor: "#fffdf9",
                }}
              >
                <Link
                  href={`/works/${work.slug}`}
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 600,
                    color: "#2c221a",
                  }}
                >
                  {work.title}
                </Link>
                <div style={{ fontSize: "0.88rem", color: "#6b5d50", marginTop: "0.25rem", display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <span>{LANGUAGE_LABELS[work.language] ?? work.language}</span>
                  <span>·</span>
                  <span>{GENRE_LABELS[work.genre] ?? work.genre}</span>
                  {work.chapterCount > 1 && <span>· Глав: {work.chapterCount}</span>}
                  <span>· Реакций: {work.reactionCount}</span>
                  <span>· Комментариев: {work.commentCount}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
