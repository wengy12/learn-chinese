export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "learn-chinese-theme";

export function parseStoredTheme(raw: string | null): ThemePreference | null {
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  return null;
}

export function readInitialThemePreference(): ThemePreference {
  try {
    return parseStoredTheme(localStorage.getItem(THEME_STORAGE_KEY)) ?? "system";
  } catch {
    return "system";
  }
}

export function persistThemePreference(mode: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    /* ignore quota / private mode */
  }
}
