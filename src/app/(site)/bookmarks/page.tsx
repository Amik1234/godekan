import type { Metadata } from "next";
import { BookmarksList } from "@/components/BookmarksList";

export const metadata: Metadata = {
  title: "Избранное | Бумажный годекан",
  description: "Сохранённые произведения для чтения на сайте «Бумажный годекан».",
};

export default function BookmarksPage() {
  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <p className="godekan-kicker">Закладки читателя</p>
        <h1 className="godekan-h1">Избранные произведения</h1>
        <p className="godekan-subtitle">
          Тексты, сохранённые на этом устройстве для быстрого возврата к чтению.
        </p>
      </header>

      <BookmarksList />
    </main>
  );
}
