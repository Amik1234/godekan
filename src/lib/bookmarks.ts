export const BOOKMARKS_STORAGE_KEY = "godekan_bookmarks";
export const BOOKMARKS_CHANGED_EVENT = "godekan-bookmarks-changed";

export interface BookmarkItem {
  slug: string;
  title: string;
  authorName: string | null;
  language: string;
  genre: string;
  savedAt: string;
}

export type BookmarkInput = Omit<BookmarkItem, "savedAt">;

export function parseBookmarks(raw: string | null): BookmarkItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BookmarkItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as BookmarkItem).slug === "string" &&
        typeof (item as BookmarkItem).title === "string",
    );
  } catch {
    return [];
  }
}

export function toggleBookmarkInList(
  list: BookmarkItem[],
  input: BookmarkInput,
  nowIso = new Date().toISOString(),
): { items: BookmarkItem[]; saved: boolean } {
  const exists = list.some((item) => item.slug === input.slug);
  if (exists) {
    return {
      items: list.filter((item) => item.slug !== input.slug),
      saved: false,
    };
  }

  return {
    items: [
      {
        ...input,
        savedAt: nowIso,
      },
      ...list,
    ],
    saved: true,
  };
}

export function readBookmarks(): BookmarkItem[] {
  if (typeof window === "undefined") return [];
  return parseBookmarks(window.localStorage.getItem(BOOKMARKS_STORAGE_KEY));
}

export function isBookmarked(slug: string): boolean {
  return readBookmarks().some((item) => item.slug === slug);
}

export function toggleBookmark(input: BookmarkInput): boolean {
  if (typeof window === "undefined") return false;
  const current = readBookmarks();
  const { items, saved } = toggleBookmarkInList(current, input);
  window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(BOOKMARKS_CHANGED_EVENT));
  return saved;
}

export function removeBookmark(slug: string): BookmarkItem[] {
  if (typeof window === "undefined") return [];
  const next = readBookmarks().filter((item) => item.slug !== slug);
  window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(BOOKMARKS_CHANGED_EVENT));
  return next;
}
