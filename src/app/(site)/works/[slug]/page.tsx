import Link from "next/link";
import { notFound } from "next/navigation";
import { GENRE_LABELS } from "@/collections/Works";
import { LANGUAGE_LABELS } from "@/lib/languages";
import { findPublishedWorkBySlug } from "@/lib/works";

export const dynamic = "force-dynamic";

interface WorkPageProps {
  params: Promise<{ slug: string }>;
}

export default async function WorkDetailPage({ params }: WorkPageProps) {
  const { slug } = await params;
  const { work, unavailable } = await findPublishedWorkBySlug(slug);

  if (unavailable) {
    return (
      <main>
        <p style={{ marginBottom: "1rem" }}>
          <Link href="/works" style={{ color: "#5c5146" }}>
            ← Ко всем публикациям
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
            Произведение временно недоступно: не удалось подключиться к базе данных.
          </p>
        </section>
      </main>
    );
  }

  if (!work) {
    notFound();
  }

  return (
    <main>
      <p style={{ marginBottom: "1.5rem" }}>
        <Link href="/works" style={{ color: "#5c5146" }}>
          ← Ко всем публикациям
        </Link>
      </p>

      <article
        style={{
          padding: "1.75rem",
          border: "1px solid #dfd6c9",
          borderRadius: "8px",
          backgroundColor: "#fffdf9",
        }}
      >
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          {work.title}
        </h1>
        <p style={{ margin: "0 0 1.25rem", color: "#6b5d50" }}>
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
        </p>

        {work.originalWork && (
          <p
            style={{
              margin: "0 0 1.25rem",
              padding: "0.65rem 0.9rem",
              borderLeft: "3px solid #dfd6c9",
              backgroundColor: "#faf7f2",
              fontSize: "0.95rem",
              color: "#5c5146",
            }}
          >
            Перевод произведения:{" "}
            {work.originalWork.slug ? (
              <Link
                href={`/works/${work.originalWork.slug}`}
                style={{ color: "#2c221a" }}
              >
                {work.originalWork.title}
              </Link>
            ) : (
              <span>{work.originalWork.title}</span>
            )}
          </p>
        )}

        <div style={{ whiteSpace: "pre-line", fontSize: "1.05rem" }}>
          {work.body}
        </div>
      </article>
    </main>
  );
}
