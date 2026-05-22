import { useLayoutEffect } from "react";
import type { ThemePreference } from "@/shared/theme/themePreference";

/** Applies Tailwind `dark` on `<html>` from preference + system media when needed. */
export function useHtmlThemeEffect(mode: ThemePreference): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (mode === "light") {
      root.classList.remove("dark");
      return;
    }
    if (mode === "dark") {
      root.classList.add("dark");
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.classList.toggle("dark", mq.matches);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode]);
}
