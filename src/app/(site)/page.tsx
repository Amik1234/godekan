import Link from "next/link";
import { GENRE_LABELS } from "@/collections/Works";
import { OrnamentDivider } from "@/components/OrnamentDivider";
import { listContests } from "@/lib/contests/queries";
import { listDuels } from "@/lib/duels/queries";
import { listPublishedIssues } from "@/lib/journal/queries";
import { LANGUAGE_LABELS, LANGUAGES } from "@/lib/languages";
import { listPeople } from "@/lib/people";
import { formatPostDate, listPublishedPosts } from "@/lib/posts";
import { listTopWorks } from "@/lib/topWorks";
import { listPublishedWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

function makeExcerpt(body: string, maxLength = 160): string {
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
    <main style={{ display: "grid", gap: "1.75rem" }}>
      <section className="godekan-hero" style={{ padding: "1.75rem" }}>
        <div className="godekan-masthead">
          <div>
            <p className="godekan-kicker">Литературный альманах и клуб авторов</p>
            <h1 className="godekan-h1" style={{ marginBottom: "0.75rem" }}>
              Бумажный годекан
            </h1>
            <p className="godekan-subtitle" style={{ marginBottom: "1.25rem" }}>
              Пространство современной литературы Дагестана и Кавказа. Проза,
              поэзия, переводы, рецензии и авторские заметки на 9 языках.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.6rem",
                marginBottom: "1rem",
              }}
            >
              <Link href="/works" className="godekan-btn godekan-btn-primary">
                Читать произведения
              </Link>
              <Link href="/cabinet" className="godekan-btn">
                Опубликовать текст
              </Link>
              <Link href="/top" className="godekan-btn">
                Открыть ТОП месяца
              </Link>
              <Link href="/poster" className="godekan-btn">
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
                  flex: "1 1 200px",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "4px",
                  border: "1px solid var(--border-strong)",
                  backgroundColor: "var(--bg-paper)",
                  fontSize: "0.92rem",
                }}
              />
              <button type="submit" className="godekan-btn">
                Найти
              </button>
            </form>

            <div
              className="godekan-meta"
              style={{ display: "flex", gap: "1.1rem", flexWrap: "wrap" }}
            >
              <span>Произведений: {worksResult.works.length}</span>
              <span>Участников: {peopleResult.people.length}</span>
              <span>
                Активных языков: {activeLanguagesCount} из {LANGUAGES.length}
              </span>
            </div>
          </div>

          <figure className="godekan-artwork-frame">
            <img
              src="/images/hero-godekan.jpg"
              alt="Каменный годекан в горном ауле Дагестана на рассвете, книжная гравюра"
            />
            <figcaption className="godekan-artwork-caption">
              Литография альманаха «Бумажный годекан»
            </figcaption>
          </figure>
        </div>
      </section>

      <OrnamentDivider />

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

      <div className="godekan-spread">
        <div className="godekan-spread-main">
          {latestIssue && (
            <section
              className="godekan-card"
              style={{ borderTop: "3px solid var(--accent-ochre)" }}
              aria-labelledby="latest-issue-heading"
            >
              <div className="godekan-issue-spread">
                <div className="godekan-artwork-frame">
                  <img
                    src="/images/journal-cover.jpg"
                    alt={`Обложка выпуска №${latestIssue.issueNumber}`}
                  />
                </div>
                <div>
                  <p className="godekan-kicker">
                    Свежий выпуск журнала · №{latestIssue.issueNumber}
                  </p>
                  <h2 id="latest-issue-heading" style={{ margin: "0.2rem 0 0.5rem" }}>
                    <Link href={`/journal/${latestIssue.slug}`} className="godekan-link">
                      {latestIssue.title}
                    </Link>
                  </h2>
                  {latestIssue.editorialNote && (
                    <p style={{ margin: "0 0 0.85rem", color: "var(--ink-secondary)" }}>
                      {latestIssue.editorialNote}
                    </p>
                  )}
                  <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                    <Link
                      href={`/journal/${latestIssue.slug}`}
                      className="godekan-btn godekan-btn-primary"
                    >
                      Читать выпуск
                    </Link>
                    <a
                      href={`/api/journal/${latestIssue.slug}/export?format=epub`}
                      className="godekan-btn"
                    >
                      Скачать EPUB
                    </a>
                  </div>
                </div>
              </div>
            </section>
          )}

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
                style={{ fontSize: "1.4rem", margin: 0 }}
              >
                Свежие публикации
              </h2>
              <Link href="/works" className="godekan-meta">
                Все произведения
              </Link>
            </div>

            {worksResult.unavailable ? (
              <div className="godekan-card">
                <p className="godekan-muted" style={{ margin: 0 }}>
                  Список произведений временно недоступен.
                </p>
              </div>
            ) : recentWorks.length === 0 ? (
              <div className="godekan-card">
                <p className="godekan-muted" style={{ margin: 0 }}>
                  Опубликованных произведений пока нет.
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "0.85rem" }}>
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
                    <h3 style={{ fontSize: "1.22rem", margin: "0 0 0.4rem" }}>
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
                          fontSize: "0.96rem",
                        }}
                      >
                        {makeExcerpt(work.body)}
                      </p>
                    )}
                    <div
                      className="godekan-meta"
                      style={{ display: "flex", gap: "0.9rem", flexWrap: "wrap" }}
                    >
                      {work.chapterCount > 1 && <span>Глав: {work.chapterCount}</span>}
                      <span>Реакций: {work.reactionCount}</span>
                      <span>Комментариев: {work.commentCount}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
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
              <h2 id="featured-heading" style={{ fontSize: "1.35rem", margin: 0 }}>
                Избранное месяца
              </h2>
              <Link href="/top" className="godekan-meta">
                Весь рейтинг
              </Link>
            </div>

            {topResult.unavailable ? (
              <div className="godekan-card">
                <p className="godekan-muted" style={{ margin: 0 }}>
                  Рейтинг временно недоступен.
                </p>
              </div>
            ) : featuredWorks.length === 0 ? (
              <div className="godekan-card">
                <p className="godekan-muted" style={{ margin: 0 }}>
                  Подборка избранного формируется по откликам читателей.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: "0.85rem",
                }}
              >
                {featuredWorks.map((item, idx) => (
                  <article
                    key={String(item.id)}
                    className="godekan-card"
                    style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}
                  >
                    <div className="godekan-meta">
                      <span style={{ color: "var(--accent-ochre)", fontWeight: 600 }}>
                        №{idx + 1}
                      </span>{" "}
                      · {LANGUAGE_LABELS[item.language] ?? item.language} ·{" "}
                      {GENRE_LABELS[item.genre] ?? item.genre}
                    </div>
                    <h3 style={{ fontSize: "1.12rem", margin: 0 }}>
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
                      style={{ marginTop: "auto", paddingTop: "0.3rem" }}
                    >
                      Откликов: {item.reactionsCount} · Обсуждений:{" "}
                      {item.commentsCount}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="godekan-spread-rail" aria-label="Жизнь клуба">
          <div className="godekan-card">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                marginBottom: "0.65rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <div className="godekan-vignette">
                  <img
                    src="/images/contests-laurel.jpg"
                    alt="Виньетка литературных конкурсов"
                  />
                </div>
                <h2 style={{ fontSize: "1.18rem", margin: 0 }}>
                  Активные конкурсы
                </h2>
              </div>
              <Link href="/contests" className="godekan-meta">
                Все
              </Link>
            </div>
            {activeContests.length === 0 ? (
              <p className="godekan-muted" style={{ margin: 0, fontSize: "0.93rem" }}>
                Сейчас нет открытых конкурсов.{" "}
                <Link href="/contests">Архив</Link>
              </p>
            ) : (
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  display: "grid",
                  gap: "0.55rem",
                }}
              >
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
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                marginBottom: "0.65rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <div className="godekan-vignette">
                  <img
                    src="/images/duels-crest.jpg"
                    alt="Герб поэтических дуэлей"
                  />
                </div>
                <h2 style={{ fontSize: "1.18rem", margin: 0 }}>
                  Дуэли 2.0
                </h2>
              </div>
              <Link href="/duels" className="godekan-meta">
                Все
              </Link>
            </div>
            {activeDuels.length === 0 ? (
              <p className="godekan-muted" style={{ margin: 0, fontSize: "0.93rem" }}>
                Открытых вызовов пока нет.{" "}
                <Link href="/duels">Бросить вызов</Link>
              </p>
            ) : (
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  display: "grid",
                  gap: "0.55rem",
                }}
              >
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

          <section className="godekan-card" aria-labelledby="languages-heading">
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                marginBottom: "0.65rem",
              }}
            >
              <h2 id="languages-heading" style={{ fontSize: "1.18rem", margin: 0 }}>
                Языки годекана
              </h2>
              <Link href="/works" className="godekan-meta">
                Все
              </Link>
            </div>
            <nav
              aria-label="Разделы по языкам"
              style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}
            >
              {LANGUAGES.map((lang) => (
                <Link
                  key={lang.slug}
                  href={`/works?language=${lang.slug}`}
                  className="godekan-pill"
                  style={{ fontSize: "0.82rem", padding: "0.28rem 0.6rem" }}
                >
                  {lang.label}
                </Link>
              ))}
            </nav>
          </section>

          <div className="godekan-card">
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                marginBottom: "0.65rem",
              }}
            >
              <h2 style={{ fontSize: "1.18rem", margin: 0 }}>Блоги авторов</h2>
              <Link href="/posts" className="godekan-meta">
                Все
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
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.1rem",
                  display: "grid",
                  gap: "0.5rem",
                }}
              >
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
                marginBottom: "0.65rem",
              }}
            >
              <h2 style={{ fontSize: "1.18rem", margin: 0 }}>Новости журнала</h2>
              <Link href="/news" className="godekan-meta">
                Все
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
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.1rem",
                  display: "grid",
                  gap: "0.5rem",
                }}
              >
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
        </aside>
      </div>
    </main>
  );
}
