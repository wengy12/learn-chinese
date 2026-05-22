import { Monitor, Moon, Sun } from "lucide-react";
import { useThemeMode } from "@/shared/theme/useThemeMode";

const BTN =
  "inline-flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:bg-accent-muted/40 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ThemeToggle() {
  const { mode, setMode } = useThemeMode();

  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border-subtle bg-surface/80 p-0.5 shadow-sm backdrop-blur-sm"
      role="radiogroup"
      aria-label="Тема оформления"
    >
      <button
        type="button"
        role="radio"
        aria-checked={mode === "light"}
        title="День"
        onClick={() => setMode("light")}
        className={`${BTN} ${mode === "light" ? "bg-accent-muted/50 text-primary" : ""}`}
      >
        <Sun className="h-4 w-4" aria-hidden />
        <span className="sr-only">День</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={mode === "system"}
        title="Авто"
        onClick={() => setMode("system")}
        className={`${BTN} ${mode === "system" ? "bg-accent-muted/50 text-primary" : ""}`}
      >
        <Monitor className="h-4 w-4" aria-hidden />
        <span className="sr-only">Авто</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={mode === "dark"}
        title="Ночь"
        onClick={() => setMode("dark")}
        className={`${BTN} ${mode === "dark" ? "bg-accent-muted/50 text-primary" : ""}`}
      >
        <Moon className="h-4 w-4" aria-hidden />
        <span className="sr-only">Ночь</span>
      </button>
    </div>
  );
}
