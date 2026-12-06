"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Главная" },
  { href: "/works", label: "Произведения" },
  { href: "/search", label: "Поиск" },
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
] as const;

export function Header({
  currentUser = null,
}: {
  currentUser?: { id: string; name: string } | null;
}) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/users/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="godekan-header">
      <div className="godekan-header-inner">
        <Link href="/" className="godekan-brand">
          <span className="godekan-brand-title">Бумажный годекан</span>
          <span className="godekan-brand-sub">
            Литературный журнал и сообщество авторов
          </span>
        </Link>

        <nav className="godekan-nav" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  isActive ? "godekan-nav-link is-active" : "godekan-nav-link"
                }
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}

          {currentUser ? (
            <>
              <Link
                href="/cabinet"
                className={
                  pathname === "/cabinet" || pathname.startsWith("/cabinet/")
                    ? "godekan-nav-link is-active"
                    : "godekan-nav-link"
                }
              >
                Кабинет ({currentUser.name})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="godekan-nav-link"
                style={{ cursor: "pointer", background: "transparent", border: "none" }}
              >
                {loggingOut ? "Выход..." : "Выйти"}
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className={
                pathname === "/login"
                  ? "godekan-nav-link is-active"
                  : "godekan-nav-link"
              }
            >
              Войти
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
