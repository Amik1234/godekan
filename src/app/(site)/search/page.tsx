import Link from "next/link";
import { LANGUAGES } from "@/lib/languages";
import { searchCatalog } from "@/lib/search/queries";

export const dynamic = "force-dynamic";

export default async function SearchPage(props: {
  searchParams: Promise<{ q?: string; language?: string }>;
}) {
  const sp = await props.searchParams;
  const rawQuery = typeof sp.q === "string" ? sp.q : "";
  const selectedLanguage = typeof sp.language === "string" ? sp.language : "";

  const result = await searchCatalog({
    query: rawQuery,
    language: selectedLanguage || undefined,
  });

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/works-library.jpg"
              alt="Библиотека годекана"
            />
          </div>
          <div>
            <p className="godekan-kicker">Поиск по библиотеке</p>
            <h1 className="godekan-h1">Поиск по текстам и авторам</h1>
            <p className="godekan-subtitle">
              Поиск учитывает особенности дагестанских алфавитов (включая палочку Ӏ и диграфы).
            </p>
          </div>
        </div>

        <form
          method="get"
          action="/search"
          style={{
            display: "flex",
            gap: "0.6rem",
            flexWrap: "wrap",
            marginTop: "1rem",
          }}
        >
          <input
            type="search"
            name="q"
            defaultValue={rawQuery}
            placeholder="Введите слово, название или имя автора..."
            style={{
              flex: "1 1 260px",
              padding: "0.6rem 0.75rem",
              borderRadius: "6px",
              border: "1px solid var(--border-stone)",
            }}
          />
          <select
            name="language"
            defaultValue={selectedLanguage}
            style={{
              padding: "0.6rem 0.75rem",
              borderRadius: "6px",
              border: "1px solid var(--border-stone)",
            }}
          >
            <option value="">Все языки</option>
            {LANGUAGES.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.label}
              </option>
            ))}
          </select>
          <button type="submit" className="godekan-btn godekan-btn-primary">
            Найти
          </button>
        </form>
      </header>

      {result.unavailable ? (
        <div className="godekan-card">
          <p className="godekan-muted">
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </div>
      ) : !result.query ? (
        <div className="godekan-card">
          <p className="godekan-muted">
            Введите поисковый запрос выше, чтобы найти произведения или авторов.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <section className="godekan-card">
            <h2 style={{ marginBottom: "0.75rem" }}>
              Произведения ({result.works.length})
            </h2>
            {result.works.length === 0 ? (
              <p className="godekan-muted">По запросу «{result.query}» произведений не найдено.</p>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {result.works.map((w) => (
                  <article key={w.id} style={{ borderBottom: "1px solid var(--border-stone)", paddingBottom: "0.75rem" }}>
                    <p className="godekan-kicker" style={{ marginBottom: "0.2rem" }}>
                      {w.languageLabel} · {w.authorName}
                    </p>
                    <h3 style={{ margin: "0 0 0.35rem" }}>
                      <Link href={`/works/${w.slug}`} className="godekan-link">
                        {w.title}
                      </Link>
                    </h3>
                    {w.excerpt && <p className="godekan-muted" style={{ margin: 0 }}>{w.excerpt}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="godekan-card">
            <h2 style={{ marginBottom: "0.75rem" }}>
              Авторы и участники ({result.authors.length})
            </h2>
            {result.authors.length === 0 ? (
              <p className="godekan-muted">По запросу «{result.query}» участников не найдено.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.5rem" }}>
                {result.authors.map((a) => (
                  <li key={a.id}>
                    {a.slug ? (
                      <Link href={`/people/${a.slug}`} className="godekan-link">
                        {a.name}
                      </Link>
                    ) : (
                      a.name
                    )}{" "}
                    <span className="godekan-muted">
                      – {a.rankTitle}
                      {a.aulOrigin ? ` · ${a.aulOrigin}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="godekan-card">
            <h2 style={{ marginBottom: "0.75rem" }}>
              Блоги и новости ({result.posts.length})
            </h2>
            {result.posts.length === 0 ? (
              <p className="godekan-muted">По запросу «{result.query}» записей не найдено.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
                {result.posts.map((p) => (
                  <li key={p.id}>
                    <span className="godekan-kicker">{p.typeLabel}</span>{" "}
                    <Link
                      href={p.typeLabel === "Новость" ? `/news#${p.slug}` : `/posts#${p.slug}`}
                      className="godekan-link"
                    >
                      {p.title}
                    </Link>
                    {p.excerpt && <p className="godekan-muted" style={{ margin: "0.2rem 0 0" }}>{p.excerpt}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="godekan-card">
            <h2 style={{ marginBottom: "0.75rem" }}>
              Выпуски журнала ({result.issues.length})
            </h2>
            {result.issues.length === 0 ? (
              <p className="godekan-muted">По запросу «{result.query}» выпусков не найдено.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.5rem" }}>
                {result.issues.map((iss) => (
                  <li key={iss.id}>
                    <Link href={`/journal/${iss.slug}`} className="godekan-link">
                      Выпуск №{iss.issueNumber}: {iss.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
