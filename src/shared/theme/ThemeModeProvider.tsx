import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  parseStoredTheme,
  persistThemePreference,
  readInitialThemePreference,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/shared/theme/themePreference";
import { ThemeModeContext } from "@/shared/theme/themeModeContext";
import { useHtmlThemeEffect } from "@/shared/theme/useHtmlThemeEffect";

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemePreference>(readInitialThemePreference);

  useHtmlThemeEffect(mode);

  useLayoutEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      const next = parseStoredTheme(e.newValue);
      if (next) setModeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setMode = useCallback((next: ThemePreference) => {
    setModeState(next);
    persistThemePreference(next);
  }, []);

  const value = useMemo(
    () => ({
      mode,
      setMode,
    }),
    [mode, setMode]
  );

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}
