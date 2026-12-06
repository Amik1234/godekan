import Link from "next/link";
import type { Metadata } from "next";
import { Inter, Noto_Serif } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { getCurrentHeaderUser } from "@/lib/cabinet/queries";
import "../globals.css";

const notoSerif = Noto_Serif({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Бумажный годекан",
  description:
    "Литературный журнал и сообщество авторов на языках Дагестана и русском языке",
};

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const currentUser = await getCurrentHeaderUser();
  return (
    <html lang="ru" className={`${notoSerif.variable} ${inter.variable}`}>
      <body>
        <Header currentUser={currentUser} />
        <div className="godekan-shell">{children}</div>
        <footer className="godekan-footer">
          <div className="godekan-footer-inner">
            <span>
              «Бумажный годекан» – литературный журнал и сообщество авторов
            </span>
            <nav style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }} aria-label="Ссылки подвала">
              <Link href="/about" style={{ color: "inherit" }}>О клубе и правила</Link>
              <Link href="/poster" style={{ color: "inherit" }}>Памятка авторам</Link>
              <Link href="/privacy" style={{ color: "inherit" }}>Политика данных (152-ФЗ)</Link>
              <Link href="/search" style={{ color: "inherit" }}>Поиск</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
