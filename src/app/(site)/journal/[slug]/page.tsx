import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedIssueBySlug } from "@/lib/journal/queries";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const { issue } = await getPublishedIssueBySlug(slug);

  if (!issue) {
    return {
      title: "Выпуск журнала | Бумажный годекан",
    };
  }

  const fullTitle = `Выпуск №${issue.issueNumber}: ${issue.title}`;
  const description =
    issue.editorialNote ||
    `Литературный альманах «Бумажный годекан», выпуск №${issue.issueNumber}.`;

  return {
    title: `${fullTitle} | Бумажный годекан`,
    description,
    openGraph: {
      title: fullTitle,
      description,
      type: "article",
    },
  };
}

export default async function JournalIssueDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const { issue, unavailable } = await getPublishedIssueBySlug(slug);

  if (unavailable) {
    return (
      <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
        <div className="godekan-card">
          <p className="godekan-muted">
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </div>
      </main>
    );
  }

  if (!issue) {
    notFound();
  }

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <p style={{ marginBottom: "1rem" }}>
        <Link href="/journal" className="godekan-link">
          ← Все выпуски журнала
        </Link>
      </p>

      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <p className="godekan-kicker">Выпуск №{issue.issueNumber}</p>
        <h1 className="godekan-h1">{issue.title}</h1>
        {issue.editorialNote && (
          <p className="godekan-subtitle">{issue.editorialNote}</p>
        )}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <a
            href={`/api/journal/${issue.slug}/export?format=epub`}
            className="godekan-btn godekan-btn-primary"
          >
            Скачать сборник (EPUB)
          </a>
          <a
            href={`/api/journal/${issue.slug}/export?format=html`}
            target="_blank"
            rel="noopener noreferrer"
            className="godekan-btn"
          >
            Версия для печати / PDF
          </a>
        </div>
      </header>

      <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginBottom: "0.75rem" }}>Содержание номера</h2>
        {issue.works.length === 0 ? (
          <p className="godekan-muted">В этом выпуске пока нет произведений.</p>
        ) : (
          <ol style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.5rem" }}>
            {issue.works.map((work) => (
              <li key={work.id}>
                <a href={`#work-${work.id}`} className="godekan-link">
                  {work.title}
                </a>{" "}
                <span className="godekan-muted">
                  – {work.authorName} ({work.languageLabel}, {work.genreLabel})
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div style={{ display: "grid", gap: "1.5rem" }}>
        {issue.works.map((work) => (
          <article key={work.id} id={`work-${work.id}`} className="godekan-card">
            <p className="godekan-kicker">
              {work.languageLabel} · {work.genreLabel}
            </p>
            <h2 style={{ marginTop: "0.25rem", marginBottom: "0.25rem" }}>{work.title}</h2>
            <p className="godekan-muted" style={{ marginBottom: "1rem" }}>
              Автор: {work.authorName}
            </p>
            <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75 }}>{work.body}</div>
          </article>
        ))}
      </div>
    </main>
  );
}
