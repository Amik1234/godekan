"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BOOKMARKS_CHANGED_EVENT,
  readBookmarks,
  removeBookmark,
  type BookmarkItem,
} from "@/lib/bookmarks";
import { LANGUAGE_LABELS } from "@/lib/languages";

const GENRE_LABELS: Record<string, string> = {
  poetry: "Поэзия",
  prose: "Проза",
  essay: "Эссе",
  translation: "Перевод",
};

export function BookmarksList() {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sync = () => {
      setItems(readBookmarks());
      setLoaded(true);
    };
    sync();
    window.addEventListener(BOOKMARKS_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(BOOKMARKS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!loaded) {
    return (
      <section className="godekan-card">
        <p className="godekan-muted" style={{ margin: 0 }}>
          Загрузка сохранённых произведений...
        </p>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="godekan-card">
        <p style={{ margin: "0 0 0.75rem" }}>
          Вы ещё не добавили ни одного произведения в избранное.
        </p>
        <Link href="/works" className="godekan-btn godekan-btn-primary">
          Перейти к произведениям
        </Link>
      </section>
    );
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      {items.map((item) => (
        <article
          key={item.slug}
          className="godekan-card"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <p className="godekan-kicker" style={{ marginBottom: "0.25rem" }}>
              {LANGUAGE_LABELS[item.language as keyof typeof LANGUAGE_LABELS] ?? item.language}
              {" · "}
              {GENRE_LABELS[item.genre] ?? item.genre}
              {item.authorName ? ` · ${item.authorName}` : ""}
            </p>
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
              <Link href={`/works/${item.slug}`} className="godekan-link">
                {item.title}
              </Link>
            </h2>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link href={`/works/${item.slug}`} className="godekan-btn">
              Читать
            </Link>
            <button
              type="button"
              onClick={() => setItems(removeBookmark(item.slug))}
              className="godekan-btn"
              style={{ color: "var(--accent-terracotta)" }}
            >
              Убрать
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
