import Link from "next/link";
import { listPublishedIssues } from "@/lib/journal/queries";

export const dynamic = "force-dynamic";

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function JournalPage() {
  const { issues, unavailable } = await listPublishedIssues();

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div className="godekan-issue-spread">
          <div className="godekan-artwork-frame">
            <img
              src="/images/journal-cover.jpg"
              alt="Обложка альманаха Бумажный годекан"
            />
          </div>
          <div>
            <p className="godekan-kicker">Онлайн-журнал и электронные сборники</p>
            <h1 className="godekan-h1">Журнал «Бумажный годекан»</h1>
            <p className="godekan-subtitle">
              Периодические номера с лучшими произведениями авторов клуба. Каждый выпуск
              можно читать онлайн или скачать в формате EPUB и версии для печати (PDF).
            </p>
          </div>
        </div>
      </header>

      {unavailable ? (
        <div className="godekan-card">
          <p className="godekan-muted">
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </div>
      ) : issues.length === 0 ? (
        <div className="godekan-card">
          <p className="godekan-muted">Опубликованных выпусков журнала пока нет.</p>
        </div>
      ) : (
        <div className="godekan-grid">
          {issues.map((issue) => {
            const dateStr = formatDate(issue.publishedAt);
            return (
              <article key={issue.id} className="godekan-card">
                <p className="godekan-kicker">Выпуск №{issue.issueNumber}</p>
                <h2 style={{ marginTop: "0.25rem", marginBottom: "0.5rem" }}>
                  <Link href={`/journal/${issue.slug}`} className="godekan-link">
                    {issue.title}
                  </Link>
                </h2>
                {dateStr && (
                  <p className="godekan-muted" style={{ fontSize: "0.9rem", marginBottom: "0.5rem" }}>
                    Дата выхода: {dateStr}
                  </p>
                )}
                {issue.editorialNote && (
                  <p style={{ marginBottom: "0.75rem" }}>{issue.editorialNote}</p>
                )}
                <p className="godekan-muted" style={{ fontSize: "0.9rem", marginBottom: "1rem" }}>
                  Произведений в номере: {issue.workCount}
                </p>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <Link href={`/journal/${issue.slug}`} className="godekan-btn godekan-btn-primary">
                    Читать номер
                  </Link>
                  <a
                    href={`/api/journal/${issue.slug}/export?format=epub`}
                    className="godekan-btn"
                  >
                    Скачать EPUB
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
