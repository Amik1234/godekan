"use client";

import { useEffect, useState } from "react";
import {
  THEME_CHANGED_EVENT,
  THEME_STORAGE_KEY,
  resolveInitialTheme,
  toggleSiteTheme,
  type SiteTheme,
} from "@/lib/theme";

function applyThemeToDom(theme: SiteTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.style.colorScheme = theme;
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<SiteTheme>("light");

  useEffect(() => {
    const attr = document.documentElement.getAttribute("data-theme");
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = resolveInitialTheme(attr ?? stored, prefersDark);
    setTheme(initial);
    applyThemeToDom(initial);

    const onSync = () => {
      const next = resolveInitialTheme(
        document.documentElement.getAttribute("data-theme"),
        window.matchMedia("(prefers-color-scheme: dark)").matches,
      );
      setTheme(next);
    };
    window.addEventListener(THEME_CHANGED_EVENT, onSync);
    return () => window.removeEventListener(THEME_CHANGED_EVENT, onSync);
  }, []);

  function handleToggle() {
    const next = toggleSiteTheme(theme);
    setTheme(next);
    applyThemeToDom(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    window.dispatchEvent(new Event(THEME_CHANGED_EVENT));
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="godekan-theme-toggle"
      aria-label={
        theme === "dark"
          ? "Включить светлую тему"
          : "Включить тёмную тему"
      }
      title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
    >
      <span aria-hidden="true">{theme === "dark" ? "☀️" : "🌙"}</span>
      <span className="godekan-theme-label">
        {theme === "dark" ? "Светлая" : "Тёмная"}
      </span>
    </button>
  );
}
