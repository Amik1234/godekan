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
    <main style={{ display: "grid", gap: "1.5rem" }}>
      <header className="godekan-hero">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/works-library.jpg"
              alt="Библиотека Бумажного годекана"
            />
          </div>
          <div>
            <p className="godekan-kicker">Библиотека альманаха</p>
            <h1 className="godekan-h1">Публикации годекана</h1>
            <p className="godekan-subtitle">
              Проза, поэзия, рецензии, малая форма и подборки на языках Дагестана и русском языке.
            </p>
          </div>
        </div>
      </header>

      <div style={{ display: "grid", gap: "0.75rem" }}>
        <nav
          aria-label="Фильтры по языкам"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.45rem",
          }}
        >
          <Link
            href={buildFilterHref(undefined, activeGenre)}
            className={!activeLanguage ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
          >
            Все языки
          </Link>
          {LANGUAGES.map((lang) => {
            const isActive = activeLanguage === lang.slug;
            return (
              <Link
                key={lang.slug}
                href={buildFilterHref(lang.slug, activeGenre)}
                className={isActive ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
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
            gap: "0.45rem",
          }}
        >
          <Link
            href={buildFilterHref(activeLanguage, undefined)}
            className={!activeGenre ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
            style={{ fontSize: "0.84rem", minHeight: "34px", padding: "0.3rem 0.7rem" }}
          >
            Все жанры
          </Link>
          {WORK_GENRES.map((item) => {
            const isActive = activeGenre === item.slug;
            return (
              <Link
                key={item.slug}
                href={buildFilterHref(activeLanguage, item.slug)}
                className={isActive ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
                style={{ fontSize: "0.84rem", minHeight: "34px", padding: "0.3rem 0.7rem" }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {unavailable ? (
        <section className="godekan-card">
          <p style={{ margin: 0 }}>
            Лента публикаций временно недоступна: не удалось подключиться к базе данных.
          </p>
        </section>
      ) : works.length === 0 ? (
        <section className="godekan-card">
          <p className="godekan-muted" style={{ margin: 0 }}>
            По выбранным фильтрам пока нет опубликованных произведений.
          </p>
        </section>
      ) : (
        <ul
          className="godekan-grid"
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
          }}
        >
          {works.map((work) => (
            <li key={work.id} className="godekan-card" style={{ display: "flex", gap: "0.9rem", alignItems: "flex-start" }}>
              {work.coverUrl && (
                <Link href={`/works/${work.slug}`} style={{ flexShrink: 0 }}>
                  <img
                    src={work.coverUrl}
                    alt={`Обложка: ${work.title}`}
                    style={{
                      width: "76px",
                      height: "114px",
                      objectFit: "cover",
                      borderRadius: "6px",
                      border: "1px solid var(--border-stone)",
                      display: "block",
                    }}
                  />
                </Link>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", flex: 1, minWidth: 0 }}>
              <div className="godekan-meta">
                <span>{LANGUAGE_LABELS[work.language] ?? work.language}</span>
                {" · "}
                <span>{GENRE_LABELS[work.genre] ?? work.genre}</span>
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
              <h2 style={{ margin: 0, fontSize: "1.22rem" }}>
                <Link
                  href={`/works/${work.slug}`}
                  style={{ color: "var(--ink-primary)", textDecoration: "none" }}
                >
                  {work.title}
                </Link>
              </h2>
              {work.body && (
                <p
                  style={{
                    margin: "0 0 0.25rem",
                    fontSize: "0.95rem",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {work.body.length > 190
                    ? `${work.body.slice(0, 190).trimEnd()}…`
                    : work.body}
                </p>
              )}
              <div
                className="godekan-meta"
                style={{ marginTop: "auto", paddingTop: "0.35rem", display: "flex", gap: "0.9rem", flexWrap: "wrap" }}
              >
                {work.chapterCount > 1 && <span>Глав: {work.chapterCount}</span>}
                <span>Реакций: {work.reactionCount}</span>
                <span>Комментариев: {work.commentCount}</span>
              </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
