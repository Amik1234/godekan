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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SERVER_URL || "https://godekandag.ru",
  ),
  title: "Бумажный годекан",
  description:
    "Живое слово гор. Литературный круг и альманах на языках Дагестана и русском языке",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const currentUser = await getCurrentHeaderUser();
  const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem("godekan_theme");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = (stored === "light" || stored === "dark") ? stored : (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
  } catch (e) {}
})();
`;

  return (
    <html
      lang="ru"
      className={`${notoSerif.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Header currentUser={currentUser} />
        <div className="godekan-shell">{children}</div>
        <footer className="godekan-footer">
          <div className="godekan-footer-inner">
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
              <img
                src="/images/godekan-emblem.svg"
                alt=""
                width={22}
                height={22}
                style={{ borderRadius: "4px" }}
              />
              «Бумажный годекан» – живое слово гор · литературный круг Дагестана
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
