import Link from "next/link";
import { formatPostDate, type PostItem } from "@/lib/posts";

interface PostFeedProps {
  title: string;
  subtitle: string;
  posts: PostItem[];
  unavailable: boolean;
  emptyMessage: string;
  showAuthor?: boolean;
}

export function PostFeed({
  title,
  subtitle,
  posts,
  unavailable,
  emptyMessage,
  showAuthor = true,
}: PostFeedProps) {
  return (
    <main>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>{title}</h1>
        <p style={{ margin: 0, color: "#5c5146" }}>{subtitle}</p>
      </header>

      {unavailable ? (
        <section
          style={{
            padding: "1.5rem",
            border: "1px solid #dfd6c9",
            borderRadius: "8px",
            backgroundColor: "#fffdf9",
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
            border: "1px solid #dfd6c9",
            borderRadius: "8px",
            backgroundColor: "#fffdf9",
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
                  border: "1px solid #dfd6c9",
                  borderRadius: "8px",
                  padding: "1.25rem",
                  backgroundColor: "#fffdf9",
                  scrollMarginTop: "1rem",
                }}
              >
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "#7a6d61",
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
                          style={{ color: "#5c5146" }}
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
                    color: "#3d332a",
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
