"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

interface NavChild {
  href: string;
  label: string;
}

interface NavGroup {
  id: string;
  label: string;
  items: readonly NavChild[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "read",
    label: "Читать",
    items: [
      { href: "/works", label: "Произведения" },
      { href: "/journal", label: "Журнал и сборники" },
      { href: "/top", label: "ТОП работ" },
      { href: "/bookmarks", label: "Избранное" },
    ],
  },
  {
    id: "compete",
    label: "Состязания",
    items: [
      { href: "/contests", label: "Конкурсы" },
      { href: "/duels", label: "Дуэли 2.0" },
      { href: "/tournaments", label: "Турниры" },
    ],
  },
  {
    id: "honor",
    label: "Почёт",
    items: [
      { href: "/honor-board", label: "Доска почета" },
      { href: "/hall-of-fame", label: "Зал славы" },
      { href: "/nominations", label: "Ежегодные номинации" },
    ],
  },
  {
    id: "club",
    label: "Клуб",
    items: [
      { href: "/posts", label: "Блоги авторов" },
      { href: "/news", label: "Новости" },
      { href: "/people", label: "Люди" },
      { href: "/poster", label: "Авторам (правила)" },
    ],
  },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header({
  currentUser = null,
}: {
  currentUser?: {
    id: string;
    name: string;
    notificationCount?: number;
    canAccessAdmin?: boolean;
  } | null;
}) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setOpenGroup(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenGroup(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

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
          <img
            src="/images/godekan-emblem.svg"
            alt=""
            width={40}
            height={40}
            className="godekan-brand-emblem"
          />
          <span className="godekan-brand-text">
            <span className="godekan-brand-title">Бумажный годекан</span>
            <span className="godekan-brand-sub">
              Живое слово гор · Литературный круг Дагестана
            </span>
          </span>
        </Link>

        <div className="godekan-header-controls">
          <ThemeToggle />
          <button
            type="button"
            className="godekan-mobile-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="godekan-main-nav"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <span aria-hidden="true">{mobileMenuOpen ? "✕" : "☰"}</span>
            <span>{mobileMenuOpen ? "Закрыть" : "Меню"}</span>
          </button>
        </div>

        <nav
          id="godekan-main-nav"
          ref={navRef}
          className={mobileMenuOpen ? "godekan-nav is-open" : "godekan-nav"}
          aria-label="Основная навигация"
        >
          <Link
            href="/"
            className="godekan-nav-link"
            aria-current={isRouteActive(pathname, "/") ? "page" : undefined}
          >
            Главная
          </Link>

          {NAV_GROUPS.map((group) => {
            const isGroupActive = group.items.some((item) =>
              isRouteActive(pathname, item.href),
            );
            const isOpen = openGroup === group.id;

            return (
              <div key={group.id} className="godekan-nav-group">
                <button
                  type="button"
                  className={
                    isGroupActive
                      ? "godekan-nav-trigger is-active"
                      : "godekan-nav-trigger"
                  }
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() =>
                    setOpenGroup((prev) => (prev === group.id ? null : group.id))
                  }
                >
                  {group.label} {isOpen ? "▴" : "▾"}
                </button>

                {isOpen && (
                  <div className="godekan-nav-dropdown" role="menu">
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        className="godekan-nav-dropdown-link"
                        aria-current={
                          isRouteActive(pathname, item.href) ? "page" : undefined
                        }
                        onClick={() => setOpenGroup(null)}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href="/search"
            className="godekan-nav-link"
            aria-current={isRouteActive(pathname, "/search") ? "page" : undefined}
          >
            Поиск
          </Link>

          {currentUser ? (
            <div className="godekan-nav-group">
              <button
                type="button"
                className={
                  isRouteActive(pathname, "/cabinet")
                    ? "godekan-nav-trigger is-active"
                    : "godekan-nav-trigger"
                }
                aria-expanded={openGroup === "account"}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenGroup((prev) => (prev === "account" ? null : "account"))
                }
              >
                {currentUser.name}
                {typeof currentUser.notificationCount === "number" &&
                  currentUser.notificationCount > 0 && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        minWidth: "1.2rem",
                        height: "1.2rem",
                        padding: "0 0.35rem",
                        marginLeft: "0.4rem",
                        borderRadius: "999px",
                        backgroundColor: "var(--accent-terracotta)",
                        color: "#fff",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        lineHeight: 1,
                      }}
                      aria-label={`Уведомлений: ${currentUser.notificationCount}`}
                    >
                      {currentUser.notificationCount}
                    </span>
                  )}{" "}
                {openGroup === "account" ? "▴" : "▾"}
              </button>

              {openGroup === "account" && (
                <div
                  className="godekan-nav-dropdown"
                  role="menu"
                  style={{ left: "auto", right: 0 }}
                >
                  <Link
                    href="/cabinet"
                    role="menuitem"
                    className="godekan-nav-dropdown-link"
                    aria-current={
                      isRouteActive(pathname, "/cabinet") ? "page" : undefined
                    }
                    onClick={() => setOpenGroup(null)}
                  >
                    Личный кабинет
                    {typeof currentUser.notificationCount === "number" &&
                    currentUser.notificationCount > 0
                      ? ` (${currentUser.notificationCount})`
                      : ""}
                  </Link>
                  {currentUser.canAccessAdmin && (
                    <Link
                      href="/admin"
                      role="menuitem"
                      className="godekan-nav-dropdown-link"
                      onClick={() => setOpenGroup(null)}
                    >
                      Админ-панель
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="godekan-nav-dropdown-link"
                    style={{
                      width: "100%",
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--accent-terracotta)",
                    }}
                  >
                    {loggingOut ? "Выход..." : "Выйти"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="godekan-nav-link"
              aria-current={isRouteActive(pathname, "/login") ? "page" : undefined}
            >
              Войти
            </Link>
          )}
        </nav>
      </div>
      <div className="godekan-carpet-strip" aria-hidden="true" />
    </header>
  );
}
