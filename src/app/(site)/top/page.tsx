import Link from "next/link";
import { GENRE_LABELS } from "@/collections/Works";
import { LANGUAGE_LABELS, LANGUAGES, type LanguageSlug } from "@/lib/languages";
import { TOP_PERIODS, type TopPeriod } from "@/lib/topRanking";
import { listTopWorks } from "@/lib/topWorks";

export const dynamic = "force-dynamic";

interface TopPageProps {
  searchParams: Promise<{ period?: string; language?: string }>;
}

function buildTopHref(period: TopPeriod, language?: LanguageSlug): string {
  const params = new URLSearchParams();
  params.set("period", period);
  if (language) {
    params.set("language", language);
  }
  return `/top?${params.toString()}`;
}

export default async function TopPage({ searchParams }: TopPageProps) {
  const { period, language } = await searchParams;

  const activePeriod: TopPeriod = TOP_PERIODS.some((p) => p.slug === period)
    ? (period as TopPeriod)
    : "week";

  const activeLanguage: LanguageSlug | undefined = LANGUAGES.some(
    (l) => l.slug === language,
  )
    ? (language as LanguageSlug)
    : undefined;

  const { items, unavailable } = await listTopWorks({
    period: activePeriod,
    language: activeLanguage,
  });

  return (
    <main>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/top-trophy.jpg"
              alt="Кубачинская чаша рейтинга"
            />
          </div>
          <div>
            <p className="godekan-kicker">Рейтинг читателей</p>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>
              ТОП лучших работ
            </h1>
            <p className="godekan-subtitle">
              Рейтинг произведений по откликам читателей, обсуждениям и свежести публикации.
            </p>
          </div>
        </div>
      </header>

      <nav
        aria-label="Период рейтинга"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "0.75rem",
        }}
      >
        {TOP_PERIODS.map((item) => {
          const isActive = activePeriod === item.slug;
          return (
            <Link
              key={item.slug}
              href={buildTopHref(item.slug, activeLanguage)}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: isActive ? "var(--ink-primary)" : "var(--bg-card)",
                color: isActive ? "var(--bg-card)" : "var(--ink-primary)",
                textDecoration: "none",
                fontSize: "0.9rem",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <nav
        aria-label="Фильтры по языкам"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "2rem",
        }}
      >
        <Link
          href={buildTopHref(activePeriod, undefined)}
          style={{
            padding: "0.3rem 0.65rem",
            borderRadius: "6px",
            border: "1px solid var(--border-stone)",
            backgroundColor: !activeLanguage ? "var(--ink-secondary)" : "var(--bg-card)",
            color: !activeLanguage ? "var(--bg-card)" : "var(--ink-secondary)",
            textDecoration: "none",
            fontSize: "0.85rem",
          }}
        >
          Все языки
        </Link>
        {LANGUAGES.map((lang) => {
          const isActive = activeLanguage === lang.slug;
          return (
            <Link
              key={lang.slug}
              href={buildTopHref(activePeriod, lang.slug)}
              style={{
                padding: "0.3rem 0.65rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: isActive ? "var(--ink-secondary)" : "var(--bg-card)",
                color: isActive ? "var(--bg-card)" : "var(--ink-secondary)",
                textDecoration: "none",
                fontSize: "0.85rem",
              }}
            >
              {lang.label}
            </Link>
          );
        })}
      </nav>

      {unavailable ? (
        <section
          style={{
            padding: "1.5rem",
            border: "1px solid var(--border-stone)",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <p style={{ margin: 0 }}>
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </section>
      ) : items.length === 0 ? (
        <section
          style={{
            padding: "1.5rem",
            border: "1px solid var(--border-stone)",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <p style={{ margin: 0 }}>
            В выбранной категории пока нет опубликованных произведений.
          </p>
        </section>
      ) : (
        <ol
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "grid",
            gap: "0.9rem",
          }}
        >
          {items.map((work, index) => (
            <li
              key={String(work.id)}
              style={{
                border: "1px solid var(--border-stone)",
                borderRadius: "8px",
                padding: "1.15rem 1.25rem",
                backgroundColor: "var(--bg-card)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--ink-muted)",
                    marginBottom: "0.25rem",
                  }}
                >
                  #{index + 1} · {GENRE_LABELS[work.genre] ?? work.genre} ·{" "}
                  {LANGUAGE_LABELS[work.language] ?? work.language}
                </div>
                <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.25rem" }}>
                  <Link
                    href={`/works/${work.slug}`}
                    style={{ color: "#1f1a16", textDecoration: "none" }}
                  >
                    {work.title}
                  </Link>
                </h2>
                <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
                  Автор:{" "}
                  {work.authorSlug ? (
                    <Link
                      href={`/people/${work.authorSlug}`}
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      {work.authorName}
                    </Link>
                  ) : (
                    work.authorName
                  )}
                </div>
              </div>

              <div
                style={{
                  fontSize: "0.85rem",
                  color: "var(--ink-secondary)",
                  textAlign: "right",
                }}
              >
                <div>Реакций: {work.reactionsCount}</div>
                <div>Комментариев: {work.commentsCount}</div>
                <div style={{ fontWeight: 700, color: "var(--ink-primary)" }}>
                  Балл: {work.score}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
