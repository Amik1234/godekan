import Link from "next/link";
import { GENRE_LABELS, WORK_GENRES } from "@/collections/Works";
import { LANGUAGE_LABELS, LANGUAGES } from "@/lib/languages";
import { listPublishedWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

interface WorksPageProps {
  searchParams: Promise<{ language?: string; genre?: string }>;
}

function buildFilterHref(language?: string, genre?: string): string {
  const params = new URLSearchParams();
  if (language) params.set("language", language);
  if (genre) params.set("genre", genre);
  const query = params.toString();
  return query ? `/works?${query}` : "/works";
}

export default async function WorksPage({ searchParams }: WorksPageProps) {
  const { language, genre } = await searchParams;

  const activeLanguage = LANGUAGES.some((l) => l.slug === language)
    ? language
    : undefined;
  const activeGenre = WORK_GENRES.some((g) => g.slug === genre)
    ? genre
    : undefined;

  const { works, unavailable } = await listPublishedWorks({
    language: activeLanguage,
    genre: activeGenre,
  });

  return (
    <main>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          Публикации годекана
        </h1>
        <p style={{ margin: 0, color: "#5c5146" }}>
          Проза, поэзия, рецензии, малая форма и подборки на языках Дагестана и русском языке.
        </p>
      </header>

      <nav
        aria-label="Фильтры по языкам"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "0.75rem",
        }}
      >
        <Link
          href={buildFilterHref(undefined, activeGenre)}
          style={{
            padding: "0.35rem 0.7rem",
            borderRadius: "6px",
            border: "1px solid #dfd6c9",
            backgroundColor: !activeLanguage ? "#2c221a" : "#fffdf9",
            color: !activeLanguage ? "#fffdf9" : "#2c221a",
            textDecoration: "none",
            fontSize: "0.9rem",
          }}
        >
          Все языки
        </Link>
        {LANGUAGES.map((lang) => {
          const isActive = activeLanguage === lang.slug;
          return (
            <Link
              key={lang.slug}
              href={buildFilterHref(lang.slug, activeGenre)}
              style={{
                padding: "0.35rem 0.7rem",
                borderRadius: "6px",
                border: "1px solid #dfd6c9",
                backgroundColor: isActive ? "#2c221a" : "#fffdf9",
                color: isActive ? "#fffdf9" : "#2c221a",
                textDecoration: "none",
                fontSize: "0.9rem",
              }}
            >
              {lang.label}
            </Link>
          );
        })}
      </nav>

      <nav
        aria-label="Фильтры по жанрам"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "2rem",
        }}
      >
        <Link
          href={buildFilterHref(activeLanguage, undefined)}
          style={{
            padding: "0.3rem 0.65rem",
            borderRadius: "6px",
            border: "1px solid #dfd6c9",
            backgroundColor: !activeGenre ? "#5c5146" : "#fffdf9",
            color: !activeGenre ? "#fffdf9" : "#5c5146",
            textDecoration: "none",
            fontSize: "0.85rem",
          }}
        >
          Все жанры
        </Link>
        {WORK_GENRES.map((item) => {
          const isActive = activeGenre === item.slug;
          return (
            <Link
              key={item.slug}
              href={buildFilterHref(activeLanguage, item.slug)}
              style={{
                padding: "0.3rem 0.65rem",
                borderRadius: "6px",
                border: "1px solid #dfd6c9",
                backgroundColor: isActive ? "#5c5146" : "#fffdf9",
                color: isActive ? "#fffdf9" : "#5c5146",
                textDecoration: "none",
                fontSize: "0.85rem",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {unavailable ? (
        <section
          style={{
            padding: "1.25rem",
            border: "1px solid #dfd6c9",
            borderRadius: "8px",
            backgroundColor: "#fffdf9",
          }}
        >
          <p style={{ margin: 0 }}>
            Лента публикаций временно недоступна: не удалось подключиться к базе данных.
          </p>
        </section>
      ) : works.length === 0 ? (
        <section
          style={{
            padding: "1.25rem",
            border: "1px solid #dfd6c9",
            borderRadius: "8px",
            backgroundColor: "#fffdf9",
          }}
        >
          <p style={{ margin: 0 }}>
            По выбранным фильтрам пока нет опубликованных произведений.
          </p>
        </section>
      ) : (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "grid",
            gap: "1rem",
          }}
        >
          {works.map((work) => (
            <li
              key={work.id}
              style={{
                padding: "1.25rem",
                border: "1px solid #dfd6c9",
                borderRadius: "8px",
                backgroundColor: "#fffdf9",
              }}
            >
              <div style={{ marginBottom: "0.4rem" }}>
                <Link
                  href={`/works/${work.slug}`}
                  style={{
                    color: "#2c221a",
                    fontSize: "1.25rem",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  {work.title}
                </Link>
              </div>
              <div
                style={{
                  fontSize: "0.9rem",
                  color: "#6b5d50",
                  marginBottom: "0.6rem",
                }}
              >
                <span>{LANGUAGE_LABELS[work.language] ?? work.language}</span>
                {" · "}
                <span>{GENRE_LABELS[work.genre] ?? work.genre}</span>
                {work.author && (
                  <>
                    {" · "}
                    {work.author.slug ? (
                      <Link
                        href={`/people/${work.author.slug}`}
                        style={{ color: "#5c5146" }}
                      >
                        {work.author.name}
                      </Link>
                    ) : (
                      <span>{work.author.name}</span>
                    )}
                  </>
                )}
              </div>
              {work.body && (
                <p
                  style={{
                    margin: "0 0 0.65rem",
                    fontSize: "0.95rem",
                    color: "#3d342c",
                  }}
                >
                  {work.body.length > 220
                    ? `${work.body.slice(0, 220).trimEnd()}…`
                    : work.body}
                </p>
              )}
              <div style={{ fontSize: "0.85rem", color: "#7a6d61", display: "flex", gap: "0.9rem", flexWrap: "wrap" }}>
                {work.chapterCount > 1 && <span>Глав: {work.chapterCount}</span>}
                <span>Реакций: {work.reactionCount}</span>
                <span>Комментариев: {work.commentCount}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
