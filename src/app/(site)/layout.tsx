import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Бумажный годекан",
  description: "Литературный журнал и сообщество авторов",
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body
        style={{
          margin: 0,
          backgroundColor: "#faf7f2",
          color: "#1f1a16",
          fontFamily:
            'Georgia, "Times New Roman", Times, serif',
          lineHeight: 1.6,
        }}
      >
        <div
          style={{
            maxWidth: "920px",
            margin: "0 auto",
            padding: "2rem 1.25rem 4rem",
          }}
        >
          {children}
        </div>
      </body>
    </html>
  );
}
