import Link from "next/link";
import { GENRE_LABELS } from "@/collections/Works";
import { listContests } from "@/lib/contests/queries";
import { listDuels } from "@/lib/duels/queries";
import { listPublishedIssues } from "@/lib/journal/queries";
import { LANGUAGE_LABELS, LANGUAGES } from "@/lib/languages";
import { listPeople } from "@/lib/people";
import { formatPostDate, listPublishedPosts } from "@/lib/posts";
import { listTopWorks } from "@/lib/topWorks";
import { listPublishedWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

function makeExcerpt(body: string, maxLength = 150): string {
  const normalized = body.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

export default async function HomePage() {
  const [
    topResult,
    worksResult,
    blogsResult,
    newsResult,
    journalResult,
    contestsResult,
    duelsResult,
    peopleResult,
  ] = await Promise.all([
    listTopWorks({ period: "month" }),
    listPublishedWorks(),
    listPublishedPosts("blog"),
    listPublishedPosts("news"),
    listPublishedIssues(1),
    listContests(),
    listDuels(),
    listPeople(),
  ]);

  const latestIssue = journalResult.issues[0] ?? null;
  const featuredWorks = topResult.items.slice(0, 4);
  const recentWorks = worksResult.works.slice(0, 6);
  const recentBlogs = blogsResult.posts.slice(0, 3);
  const recentNews = newsResult.posts.slice(0, 3);
  const activeContests = contestsResult.contests
    .filter((c) => c.stage !== "finished")
    .slice(0, 3);
  const activeDuels = duelsResult.duels
    .filter((d) => d.status === "open" || d.status === "writing" || d.status === "voting")
    .slice(0, 3);
  const activeLanguagesCount = new Set(
    worksResult.works.map((w) => w.language),
  ).size;
  const dbUnavailable =
    topResult.unavailable &&
    worksResult.unavailable &&
    blogsResult.unavailable &&
    newsResult.unavailable;

  return (
    <main style={{ display: "grid", gap: "2.25rem" }}>
      <section
        className="godekan-card"
        style={{
          padding: "2rem 1.75rem",
          background:
            "linear-gradient(135deg, var(--bg-card) 0%, var(--bg-stone) 100%)",
        }}
      >
        <p
          className="godekan-meta"
          style={{
            margin: "0 0 0.5rem",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "var(--accent-terracotta)",
            fontWeight: 600,
          }}
        >
          Литературный журнал
        </p>
        <h1 style={{ fontSize: "2.2rem", margin: "0 0 0.75rem" }}>
          Бумажный годекан
        </h1>
        <p
          style={{
            margin: "0 0 1.25rem",
            maxWidth: "66ch",
            color: "var(--ink-secondary)",
            fontSize: "1.05rem",
          }}
        >
          Пространство современной литературы Дагестана и Кавказа. Проза,
          поэзия, переводы, рецензии и авторские заметки на 9 языках.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "1rem" }}>
          <Link
            href="/works"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "0.5rem 1rem",
              borderRadius: "6px",
              backgroundColor: "var(--ink-primary)",
              color: "var(--bg-card)",
              fontFamily: "var(--font-sans)",
              fontSize: "0.92rem",
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            Читать произведения
          </Link>
          <Link href="/cabinet" className="godekan-pill">
            Опубликовать текст
          </Link>
          <Link href="/top" className="godekan-pill">
            Открыть ТОП месяца
          </Link>
          <Link href="/poster" className="godekan-pill">
            Памятка авторам
          </Link>
        </div>

        <form
          method="get"
          action="/search"
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            marginBottom: "0.9rem",
            maxWidth: "560px",
          }}
        >
          <input
            type="search"
            name="q"
            placeholder="Найти произведение или автора..."
            aria-label="Поиск по библиотеке"
            style={{
              flex: "1 1 220px",
              padding: "0.5rem 0.75rem",
              borderRadius: "6px",
              border: "1px solid var(--border-stone)",
              backgroundColor: "var(--bg-card)",
              fontSize: "0.92rem",
            }}
          />
          <button
            type="submit"
            className="godekan-pill"
            style={{ cursor: "pointer", fontWeight: 500 }}
          >
            Найти
          </button>
        </form>

        <div className="godekan-meta" style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <span>Произведений: {worksResult.works.length}</span>
          <span>Участников: {peopleResult.people.length}</span>
          <span>Активных языков: {activeLanguagesCount} из {LANGUAGES.length}</span>
        </div>
      </section>

      {dbUnavailable && (
        <section
          className="godekan-card"
          style={{
            borderColor: "var(--accent-terracotta)",
            backgroundColor: "var(--accent-terracotta-soft)",
          }}
        >
          <p style={{ margin: 0, color: "var(--ink-primary)" }}>
            Лента публикаций временно недоступна: не удалось подключиться к базе
            данных. Попробуйте обновить страницу позже.
          </p>
        </section>
      )}

      {latestIssue && (
        <section className="godekan-card" aria-labelledby="latest-issue-heading">
          <p className="godekan-kicker">Свежий выпуск журнала · №{latestIssue.issueNumber}</p>
          <h2 id="latest-issue-heading" style={{ margin: "0.25rem 0 0.5rem" }}>
            <Link href={`/journal/${latestIssue.slug}`} className="godekan-link">
              {latestIssue.title}
            </Link>
          </h2>
          {latestIssue.editorialNote && (
            <p style={{ margin: "0 0 0.75rem", color: "var(--ink-secondary)" }}>
              {latestIssue.editorialNote}
            </p>
          )}
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <Link href={`/journal/${latestIssue.slug}`} className="godekan-pill">
              Читать выпуск
            </Link>
            <a
              href={`/api/journal/${latestIssue.slug}/export?format=epub`}
              className="godekan-pill"
            >
              Скачать EPUB
            </a>
          </div>
        </section>
      )}

      <section
        aria-labelledby="activity-heading"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1rem",
        }}
      >
        <div className="godekan-card">
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              marginBottom: "0.65rem",
            }}
          >
            <h2 id="activity-heading" style={{ fontSize: "1.25rem", margin: 0 }}>
              Активные конкурсы
            </h2>
            <Link href="/contests" className="godekan-meta">
              Все конкурсы
            </Link>
          </div>
          {activeContests.length === 0 ? (
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "0.95rem" }}>
              Сейчас нет открытых конкурсов.{" "}
              <Link href="/contests">Посмотреть архив</Link>
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.55rem" }}>
              {activeContests.map((contest) => (
                <li key={String(contest.id)}>
                  <Link href={`/contests/${contest.slug}`} style={{ fontWeight: 500 }}>
                    {contest.title}
                  </Link>{" "}
                  <span className="godekan-meta">
                    ({contest.stage === "voting" ? "идёт голосование" : "приём работ"})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="godekan-card">
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              marginBottom: "0.65rem",
            }}
          >
            <h2 style={{ fontSize: "1.25rem", margin: 0 }}>
              Дуэли 2.0 на годекане
            </h2>
            <Link href="/duels" className="godekan-meta">
              Все дуэли
            </Link>
          </div>
          {activeDuels.length === 0 ? (
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "0.95rem" }}>
              Открытых вызовов пока нет.{" "}
              <Link href="/duels">Бросить вызов</Link>
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.55rem" }}>
              {activeDuels.map((duel) => (
                <li key={String(duel.id)}>
                  <Link href={`/duels/${duel.id}`} style={{ fontWeight: 500 }}>
                    {duel.title}
                  </Link>{" "}
                  <span className="godekan-meta">
                    ({duel.status === "open" ? "открытый вызов" : duel.status === "voting" ? "голосование" : "написание"})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="languages-heading">
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "0.85rem",
          }}
        >
          <h2
            id="languages-heading"
            style={{ fontSize: "1.35rem", margin: 0 }}
          >
            Языковые разделы
          </h2>
          <Link href="/works" className="godekan-meta">
            Все публикации
          </Link>
        </div>
        <nav
          aria-label="Разделы по языкам"
          style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}
        >
          {LANGUAGES.map((lang) => (
            <Link
              key={lang.slug}
              href={`/works?language=${lang.slug}`}
              className="godekan-pill"
            >
              {lang.label}
            </Link>
          ))}
        </nav>
      </section>

      <section aria-labelledby="featured-heading">
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "0.85rem",
          }}
        >
          <h2 id="featured-heading" style={{ fontSize: "1.45rem", margin: 0 }}>
            Избранное годекана
          </h2>
          <Link href="/top" className="godekan-meta">
            Весь рейтинг
          </Link>
        </div>

        {topResult.unavailable ? (
          <div className="godekan-card">
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>
              Рейтинг временно недоступен.
            </p>
          </div>
        ) : featuredWorks.length === 0 ? (
          <div className="godekan-card">
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>
              Подборка избранного формируется по откликам читателей.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
            }}
          >
            {featuredWorks.map((item, idx) => (
              <article
                key={String(item.id)}
                className="godekan-card"
                style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
              >
                <div className="godekan-meta">
                  #{idx + 1} · {LANGUAGE_LABELS[item.language] ?? item.language} ·{" "}
                  {GENRE_LABELS[item.genre] ?? item.genre}
                </div>
                <h3 style={{ fontSize: "1.2rem", margin: 0 }}>
                  <Link
                    href={`/works/${item.slug}`}
                    style={{ color: "var(--ink-primary)", textDecoration: "none" }}
                  >
                    {item.title}
                  </Link>
                </h3>
                <div className="godekan-meta">
                  {item.authorSlug ? (
                    <Link href={`/people/${item.authorSlug}`}>
                      {item.authorName}
                    </Link>
                  ) : (
                    <span>{item.authorName}</span>
                  )}
                </div>
                <div
                  className="godekan-meta"
                  style={{ marginTop: "auto", paddingTop: "0.35rem" }}
                >
                  Откликов: {item.reactionsCount} · Обсуждений:{" "}
                  {item.commentsCount}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-works-heading">
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "0.85rem",
          }}
        >
          <h2
            id="recent-works-heading"
            style={{ fontSize: "1.45rem", margin: 0 }}
          >
            Свежие публикации
          </h2>
          <Link href="/works" className="godekan-meta">
            Все произведения
          </Link>
        </div>

        {worksResult.unavailable ? (
          <div className="godekan-card">
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>
              Список произведений временно недоступен.
            </p>
          </div>
        ) : recentWorks.length === 0 ? (
          <div className="godekan-card">
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>
              Опубликованных произведений пока нет.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.9rem" }}>
            {recentWorks.map((work) => (
              <article key={String(work.id)} className="godekan-card">
                <div className="godekan-meta" style={{ marginBottom: "0.3rem" }}>
                  {LANGUAGE_LABELS[work.language] ?? work.language} ·{" "}
                  {GENRE_LABELS[work.genre] ?? work.genre}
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
                <h3 style={{ fontSize: "1.25rem", margin: "0 0 0.45rem" }}>
                  <Link
                    href={`/works/${work.slug}`}
                    style={{ color: "var(--ink-primary)", textDecoration: "none" }}
                  >
                    {work.title}
                  </Link>
                </h3>
                {work.body && (
                  <p
                    style={{
                      margin: "0 0 0.5rem",
                      color: "var(--ink-secondary)",
                      fontSize: "0.97rem",
                    }}
                  >
                    {makeExcerpt(work.body)}
                  </p>
                )}
                <div className="godekan-meta" style={{ display: "flex", gap: "0.9rem", flexWrap: "wrap" }}>
                  {work.chapterCount > 1 && <span>Глав: {work.chapterCount}</span>}
                  <span>Реакций: {work.reactionCount}</span>
                  <span>Комментариев: {work.commentCount}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="editorial-heading"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1rem",
        }}
      >
        <div className="godekan-card">
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <h2
              id="editorial-heading"
              style={{ fontSize: "1.2rem", margin: 0 }}
            >
              Блоги авторов
            </h2>
            <Link href="/posts" className="godekan-meta">
              Все записи
            </Link>
          </div>
          {blogsResult.unavailable ? (
            <p className="godekan-meta" style={{ margin: 0 }}>
              Раздел временно недоступен.
            </p>
          ) : recentBlogs.length === 0 ? (
            <p className="godekan-meta" style={{ margin: 0 }}>
              Новых записей пока нет.
            </p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: "0.55rem" }}>
              {recentBlogs.map((post) => (
                <li key={String(post.id)}>
                  <Link href={`/posts#${post.slug}`}>{post.title}</Link>
                  {formatPostDate(post.publishedAt) && (
                    <div className="godekan-meta">
                      {formatPostDate(post.publishedAt)}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="godekan-card">
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Новости журнала</h2>
            <Link href="/news" className="godekan-meta">
              Все новости
            </Link>
          </div>
          {newsResult.unavailable ? (
            <p className="godekan-meta" style={{ margin: 0 }}>
              Раздел временно недоступен.
            </p>
          ) : recentNews.length === 0 ? (
            <p className="godekan-meta" style={{ margin: 0 }}>
              Новостей пока нет.
            </p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: "0.55rem" }}>
              {recentNews.map((post) => (
                <li key={String(post.id)}>
                  <Link href={`/news#${post.slug}`}>{post.title}</Link>
                  {formatPostDate(post.publishedAt) && (
                    <div className="godekan-meta">
                      {formatPostDate(post.publishedAt)}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
