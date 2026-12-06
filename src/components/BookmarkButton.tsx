"use client";

import { useEffect, useState } from "react";
import {
  BOOKMARKS_CHANGED_EVENT,
  isBookmarked,
  toggleBookmark,
  type BookmarkInput,
} from "@/lib/bookmarks";

export function BookmarkButton(props: BookmarkInput) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(isBookmarked(props.slug));
    sync();
    window.addEventListener(BOOKMARKS_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(BOOKMARKS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [props.slug]);

  function handleClick() {
    const next = toggleBookmark({
      slug: props.slug,
      title: props.title,
      authorName: props.authorName,
      language: props.language,
      genre: props.genre,
    });
    setSaved(next);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={saved ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
      aria-pressed={saved}
    >
      {saved ? "★ В избранном" : "☆ В избранное"}
    </button>
  );
}
