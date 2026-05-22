import { useCallback, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";

export type LearnOrTestMode = "learn" | "test";

export type LearnOrTestDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Deck tag, or `"all"` for all words. */
  tag: string;
  /** If omitted, navigates to `/learn/:tag` or `/test/:tag` with correct encoding. */
  onChoose?: (mode: LearnOrTestMode) => void;
};

function getFocusableElements(root: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]:not([disabled])",
    "button:not([disabled])",
    "textarea:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute("disabled") && el.tabIndex !== -1,
  );
}

function learnPathForTag(tag: string): string {
  return tag === "all" ? "/learn/all" : `/learn/${encodeURIComponent(tag)}`;
}

function testPathForTag(tag: string): string {
  return tag === "all" ? "/test/all" : `/test/${encodeURIComponent(tag)}`;
}

export function LearnOrTestDialog({ open, onClose, tag, onChoose }: LearnOrTestDialogProps) {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const handleChoose = useCallback(
    (mode: LearnOrTestMode) => {
      if (onChoose) {
        onChoose(mode);
      } else if (mode === "learn") {
        navigate(learnPathForTag(tag));
      } else {
        navigate(testPathForTag(tag));
      }
      onClose();
    },
    [navigate, onChoose, onClose, tag],
  );

  useEffect(() => {
    if (!open) return;
    const root = panelRef.current;
    if (!root) return;

    const first = getFocusableElements(root)[0];
    const previous = document.activeElement as HTMLElement | null;
    first?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = getFocusableElements(root);
      if (nodes.length === 0) return;
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      const active = document.activeElement as HTMLElement | undefined;
      if (e.shiftKey) {
        if (active === firstNode || (active && !root.contains(active))) {
          e.preventDefault();
          lastNode.focus();
        }
      } else if (active === lastNode) {
        e.preventDefault();
        firstNode.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (previous && typeof previous.focus === "function") {
        previous.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const heading =
    tag === "all" ? "Все слова" : `Колода «${tag.length > 40 ? `${tag.slice(0, 40)}…` : tag}»`;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-[1px]"
        aria-hidden
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-[101] w-full max-w-lg rounded-t-2xl border border-border-subtle bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:pb-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-primary">
              Как заниматься?
            </h2>
            <p className="mt-1 truncate text-xs text-secondary">{heading}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 rounded-control p-2 text-secondary hover:bg-accent-muted/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => handleChoose("learn")}
            className="flex w-full flex-col items-stretch rounded-xl bg-accent px-4 py-4 text-left text-white shadow-md transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="text-base font-semibold">Учить</span>
            <span className="mt-1 text-sm font-normal text-white/90">
              Просто листайте все карточки по очереди, без оценок.
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleChoose("test")}
            className="flex w-full flex-col items-stretch rounded-xl border-2 border-amber-500/60 bg-amber-500/15 px-4 py-4 text-left text-primary shadow-md transition hover:bg-amber-500/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:border-amber-400/50 dark:text-amber-50 dark:focus-visible:outline-amber-400"
          >
            <span className="text-base font-semibold">Тест</span>
            <span className="mt-1 text-sm font-normal text-secondary dark:text-amber-100/90">
              После переворота карточки — «Знаю» или «Не знаю»; прогресс сохраняется.
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
