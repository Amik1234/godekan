import Link from "next/link";
import { notFound } from "next/navigation";
import { ROLE_LABELS } from "@/lib/access/roles";
import { findPersonBySlug } from "@/lib/people";

export const dynamic = "force-dynamic";

interface PersonPageProps {
  params: Promise<{ slug: string }>;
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
        <p style={{ margin: 0, color: "#5c5146" }}>
          Список произведений появится здесь после подключения раздела публикаций.
        </p>
      </section>
    </main>
  );
}
