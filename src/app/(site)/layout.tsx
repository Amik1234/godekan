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
            <span>Проза, поэзия и критика на 9 языках</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
