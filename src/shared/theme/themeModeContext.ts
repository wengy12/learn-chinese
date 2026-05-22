import { createContext } from "react";
import type { ThemePreference } from "@/shared/theme/themePreference";

export type ThemeModeContextValue = {
  mode: ThemePreference;
  setMode: (mode: ThemePreference) => void;
};

export const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);