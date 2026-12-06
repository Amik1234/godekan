"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Главная" },
  { href: "/works", label: "Произведения" },
  { href: "/journal", label: "Журнал" },
  { href: "/top", label: "ТОП" },
  { href: "/contests", label: "Конкурсы" },
  { href: "/duels", label: "Дуэли" },
  { href: "/tournaments", label: "Турниры" },
  { href: "/nominations", label: "Номинации" },
  { href: "/honor-board", label: "Доска почета" },
  { href: "/hall-of-fame", label: "Зал славы" },
  { href: "/posts", label: "Блоги" },
  { href: "/news", label: "Новости" },
  { href: "/poster", label: "Авторам" },
  { href: "/people", label: "Люди" },
  { href: "/login", label: "Войти" },
] as const;

export function Header() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="godekan-header">
      <div className="godekan-header-inner">
        <Link href="/" className="godekan-brand">
          <span className="godekan-brand-title">Бумажный годекан</span>
          <span className="godekan-brand-sub">
            Литературный журнал и сообщество авторов
          </span>
        </Link>

        <nav aria-label="Основная навигация" className="godekan-nav">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className="godekan-nav-link"
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
