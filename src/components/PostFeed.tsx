import Link from "next/link";
import { formatPostDate, type PostItem } from "@/lib/posts";

interface PostFeedProps {
  title: string;
  subtitle: string;
  posts: PostItem[];
  unavailable: boolean;
  emptyMessage: string;
  showAuthor?: boolean;
  vignetteSrc?: string;
  vignetteAlt?: string;
}

export function PostFeed({
  title,
  subtitle,
  posts,
  unavailable,
  emptyMessage,
  showAuthor = true,
  vignetteSrc = "/images/posts-hearth.jpg",
  vignetteAlt = "Иллюстрация раздела",
}: PostFeedProps) {
  return (
    <main>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img src={vignetteSrc} alt={vignetteAlt} />
          </div>
          <div>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>{title}</h1>
            <p className="godekan-subtitle">{subtitle}</p>
          </div>
        </div>
      </header>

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
      ) : posts.length === 0 ? (
        <section
          style={{
            padding: "1.5rem",
            border: "1px solid var(--border-stone)",
            borderRadius: "8px",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <p style={{ margin: 0 }}>{emptyMessage}</p>
        </section>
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
          {posts.map((post) => {
            const dateLabel = formatPostDate(post.publishedAt);
            return (
              <li
                key={String(post.id)}
                id={post.slug}
                style={{
                  border: "1px solid var(--border-stone)",
                  borderRadius: "8px",
                  padding: "1.25rem",
                  backgroundColor: "var(--bg-card)",
                  scrollMarginTop: "1rem",
                }}
              >
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--ink-muted)",
                    marginBottom: "0.35rem",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.75rem",
                  }}
                >
                  {dateLabel ? <time dateTime={post.publishedAt ?? undefined}>{dateLabel}</time> : null}
                  {showAuthor && post.author ? (
                    <span>
                      Автор:{" "}
                      {post.author.slug ? (
                        <Link
                          href={`/people/${post.author.slug}`}
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          {post.author.name}
                        </Link>
                      ) : (
                        post.author.name
                      )}
                    </span>
                  ) : null}
                </div>
                <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.35rem" }}>
                  {post.title}
                </h2>
                <p
                  style={{
                    margin: 0,
                    color: "var(--ink-secondary)",
                    whiteSpace: "pre-line",
                  }}
                >
                  {post.body}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
