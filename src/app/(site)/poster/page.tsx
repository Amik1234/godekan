import Link from "next/link";
import { LANGUAGES } from "@/lib/languages";
import { formatPostDate, listPublishedPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

const CLUB_SECTIONS = [
  {
    href: "/works",
    title: "Публикации",
    description: "Проза, поэзия, рецензии, малая форма и подборки авторов клуба.",
  },
  {
    href: "/top",
    title: "ТОП годекана",
    description: "Лучшие произведения за неделю, месяц и всё время с фильтром по языкам.",
  },
  {
    href: "/posts",
    title: "Блоги авторов",
    description: "Авторские заметки, размышления и рабочие дневники.",
  },
  {
    href: "/news",
    title: "Новости клуба",
    description: "Объявления редакции, конкурсы и события сообщества.",
  },
  {
    href: "/people",
    title: "Участники",
    description: "Читатели, авторы, модераторы и их звания на годекане.",
  },
];

export default async function PosterPage() {
  const { posts, unavailable } = await listPublishedPosts("guide");

  return (
    <main style={{ display: "grid", gap: "1.75rem" }}>
      <header className="godekan-hero">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/works-library.jpg"
              alt="Памятка авторам"
            />
          </div>
          <div>
            <p className="godekan-kicker">Памятка авторам</p>
            <h1 className="godekan-h1">Каталог и памятка авторам</h1>
            <p className="godekan-subtitle">
              Путеводитель по разделам «Бумажного годекана», языкам публикаций и правилам оформления текстов.
            </p>
          </div>
        </div>
      </header>

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Разделы клуба
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "0.85rem",
          }}
        >
          {CLUB_SECTIONS.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="godekan-card"
              style={{
                display: "block",
                color: "inherit",
                textDecoration: "none",
              }}
            >
              <strong style={{ display: "block", marginBottom: "0.25rem", color: "var(--accent-indigo)" }}>
                {section.title}
              </strong>
              <span className="godekan-meta" style={{ fontSize: "0.9rem" }}>
                {section.description}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Языки публикаций
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {LANGUAGES.map((lang) => (
            <Link
              key={lang.slug}
              href={`/works?language=${lang.slug}`}
              className="godekan-pill"
            >
              {lang.label}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Правила публикации и оформления глав
        </h2>
        <article
          className="godekan-card"
          style={{
            display: "grid",
            gap: "1rem",
          }}
        >
          <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "var(--ink-secondary)", display: "grid", gap: "0.4rem" }}>
            <li>
              <strong>Язык и алфавит:</strong> выбирайте один из 9 языковых разделов. Сайт корректно отображает и ищет дагестанские символы (палочку <code>Ӏ</code>, диграфы <code>гъ</code>, <code>къ</code>, <code>кь</code>, <code>хъ</code>).
            </li>
            <li>
              <strong>Малая форма («Слово у очага»):</strong> объём ограничен 1200 символами.
            </li>
            <li>
              <strong>Проверка редакцией:</strong> в личном кабинете сохраните текст как «Черновик» или выберите «Отправить на проверку админу» – после одобрения он появится в общей ленте.
            </li>
          </ul>

          <div
            style={{
              padding: "1rem",
              borderRadius: "4px",
              backgroundColor: "var(--bg-stone)",
              border: "1px solid var(--border-stone)",
            }}
          >
            <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.05rem" }}>
              Как отметить главы, чтобы читалка построила оглавление
            </h3>
            <p style={{ margin: "0 0 0.5rem", color: "var(--ink-secondary)", fontSize: "0.95rem" }}>
              Если текст состоит из нескольких глав, начинайте заголовок каждой главы <strong>с новой отдельной строки</strong> одним из трёх способов:
            </p>
            <ul style={{ margin: "0 0 0.75rem", paddingLeft: "1.25rem", color: "var(--ink-secondary)", fontSize: "0.93rem" }}>
              <li>Ключевым словом: <code>Глава 1. Утро в горах</code>, <code>Часть 1</code>, <code>Пролог</code>, <code>Эпилог</code>, <code>Раздел</code>, <code>Песнь</code>.</li>
              <li>Заголовком со знаком <code>#</code>: <code># Название главы</code> или <code>## Название главы</code>.</li>
              <li>Римской цифрой на отдельной строке: <code>I</code>, <code>I.</code>, <code>II</code>, <code>III</code>.</li>
            </ul>
            <pre
              style={{
                margin: 0,
                padding: "0.75rem",
                borderRadius: "4px",
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-stone)",
                fontSize: "0.88rem",
                overflowX: "auto",
              }}
            >{`Пролог
Снег сошёл с вершин раньше обычного.

Глава 1. Дорога к аулу
Утро началось с тихого разговора на годекане.`}</pre>
          </div>
        </article>
      </section>

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Памятки редакции
        </h2>

        {unavailable ? (
          <div className="godekan-card">
            <p style={{ margin: 0 }}>
              База данных временно недоступна. Редакционные памятки пояятся после восстановления соединения.
            </p>
          </div>
        ) : posts.length === 0 ? (
          <article className="godekan-card">
            <p className="godekan-muted" style={{ margin: 0 }}>
              Дополнительных памяток редакции пока нет.
            </p>
          </article>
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
            {posts.map((guide) => {
              const dateLabel = formatPostDate(guide.publishedAt);
              return (
                <li key={String(guide.id)} className="godekan-card">
                  {dateLabel ? (
                    <div className="godekan-meta" style={{ marginBottom: "0.35rem" }}>
                      Обновлено: {dateLabel}
                    </div>
                  ) : null}
                  <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
                    {guide.title}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      color: "var(--ink-secondary)",
                      whiteSpace: "pre-line",
                    }}
                  >
                    {guide.body}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
