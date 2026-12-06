export const THEME_STORAGE_KEY = "godekan_theme";
export const THEME_CHANGED_EVENT = "godekan-theme-changed";

export type SiteTheme = "light" | "dark";

export function parseSiteTheme(value: unknown): SiteTheme | null {
  return value === "light" || value === "dark" ? value : null;
}

export function resolveInitialTheme(
  stored: unknown,
  prefersDark: boolean,
): SiteTheme {
  const parsed = parseSiteTheme(stored);
  if (parsed) return parsed;
  return prefersDark ? "dark" : "light";
}

export function toggleSiteTheme(current: SiteTheme): SiteTheme {
  return current === "dark" ? "light" : "dark";
}
