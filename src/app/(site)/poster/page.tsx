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
    <main>
      <header style={{ marginBottom: "1.75rem" }}>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          Каталог и памятка авторам
        </h1>
        <p style={{ margin: 0, color: "#5c5146" }}>
          Путеводитель по разделам «Бумажного годекана», языкам публикаций и правилам оформления текстов.
        </p>
      </header>

      <section style={{ marginBottom: "2rem" }}>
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
              style={{
                display: "block",
                padding: "1rem",
                border: "1px solid #dfd6c9",
                borderRadius: "8px",
                backgroundColor: "#fffdf9",
                color: "inherit",
                textDecoration: "none",
              }}
            >
              <strong style={{ display: "block", marginBottom: "0.25rem" }}>
                {section.title}
              </strong>
              <span style={{ fontSize: "0.9rem", color: "#5c5146" }}>
                {section.description}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Языки публикаций
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {LANGUAGES.map((lang) => (
            <Link
              key={lang.slug}
              href={`/works?language=${lang.slug}`}
              style={{
                padding: "0.35rem 0.7rem",
                borderRadius: "6px",
                border: "1px solid #dfd6c9",
                backgroundColor: "#fffdf9",
                color: "#2c221a",
                textDecoration: "none",
                fontSize: "0.9rem",
              }}
            >
              {lang.label}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.75rem" }}>
          Памятки редакции
        </h2>

        {unavailable ? (
          <div
            style={{
              padding: "1.25rem",
              border: "1px solid #dfd6c9",
              borderRadius: "8px",
              backgroundColor: "#fffdf9",
            }}
          >
            <p style={{ margin: 0 }}>
              База данных временно недоступна. Редакционные памятки появятся после восстановления соединения.
            </p>
          </div>
        ) : posts.length === 0 ? (
          <article
            style={{
              padding: "1.25rem",
              border: "1px solid #dfd6c9",
              borderRadius: "8px",
              backgroundColor: "#fffdf9",
            }}
          >
            <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.15rem" }}>
              Базовые правила публикации
            </h3>
            <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#3d332a" }}>
              <li>Указывайте точный язык оригинала или перевода из 9 доступных вариантов.</li>
              <li>Малая форма ограничена объёмом до 1000 символов без пробелов.</li>
              <li>Для переводов указывайте связь с оригинальным произведением.</li>
              <li>Новые тексты проходят проверку модератора перед выходом на главную витрину.</li>
            </ul>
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
                <li
                  key={String(guide.id)}
                  style={{
                    border: "1px solid #dfd6c9",
                    borderRadius: "8px",
                    padding: "1.25rem",
                    backgroundColor: "#fffdf9",
                  }}
                >
                  {dateLabel ? (
                    <div
                      style={{
                        fontSize: "0.85rem",
                        color: "#7a6d61",
                        marginBottom: "0.35rem",
                      }}
                    >
                      Обновлено: {dateLabel}
                    </div>
                  ) : null}
                  <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
                    {guide.title}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      color: "#3d332a",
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
