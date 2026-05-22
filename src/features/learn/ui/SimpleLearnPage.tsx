import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BookOpen, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { filterWordsByTag } from "@/entities/dictionary/api";
import { db } from "@/entities/dictionary/db";
import type { TagMeta, Word } from "@/entities/dictionary/model";
import { parseDeckTagParam } from "@/shared/lib/deckTagRoute";

const EMPTY_WORDS: Word[] = [];
const EMPTY_METAS: TagMeta[] = [];

const SWIPE_PX = 56;

export function SimpleLearnPage() {
  const { tag: tagParam } = useParams<{ tag: string }>();
  const tag = parseDeckTagParam(tagParam);
  const navigate = useNavigate();

  const words = useLiveQuery(() => db.words.toArray(), []) ?? EMPTY_WORDS;
  const metas = useLiveQuery(() => db.tagMeta.toArray(), []) ?? EMPTY_METAS;

  const queue = useMemo(() => filterWordsByTag(words, tag), [words, tag]);
  const meta = tag === "all" ? undefined : metas.find((m) => m.tag === tag);

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const title = tag === "all" ? "Все слова" : tag;
  const total = queue.length;
  const current = total > 0 ? queue[Math.min(index, total - 1)] : undefined;

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
    setRevealed(false);
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(total - 1, i + 1));
    setRevealed(false);
  }, [total]);

  useEffect(() => {
    setIndex(0);
    setRevealed(false);
  }, [tag]);

  useEffect(() => {
    if (total === 0) return;
    setIndex((i) => Math.min(i, total - 1));
  }, [total]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start == null || total === 0) return;
    const end = e.changedTouches[0]?.clientX ?? start;
    const dx = end - start;
    if (dx > SWIPE_PX) goPrev();
    else if (dx < -SWIPE_PX) goNext();
  };

  return (
    <div className="min-h-full bg-canvas pb-24 pt-[env(safe-area-inset-top)]">
      <header className="border-b border-border-subtle px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex shrink-0 items-center gap-1 rounded-control px-2 py-2 text-sm text-secondary hover:bg-accent-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
            Назад
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {meta?.color ? (
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden
                />
              ) : (
                <BookOpen className="h-5 w-5 shrink-0 text-accent" aria-hidden />
              )}
              <h1 className="truncate text-lg font-semibold text-primary">Учить: {title}</h1>
            </div>
            <p className="truncate text-xs text-secondary">
              {total === 0 ? "Нет слов" : `Карточка ${index + 1} из ${total}`}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-3 py-4">
        {total === 0 ? (
          <p className="rounded-card border border-dashed border-border-subtle bg-surface p-6 text-center text-sm text-secondary shadow-card">
            В этой колоде нет слов для обучения.
          </p>
        ) : current ? (
          <div
            className="rounded-card border border-border-subtle bg-surface p-6 shadow-card transition-[opacity,transform] duration-150 ease-out"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              className="w-full rounded-control border border-border-subtle bg-elevated px-4 py-10 text-center transition hover:bg-accent-muted/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <p className="font-han text-5xl font-semibold text-han">{current.han}</p>
              {!revealed ? (
                <p className="mt-4 inline-flex items-center justify-center gap-2 text-sm text-secondary">
                  <Eye className="h-4 w-4 shrink-0" aria-hidden />
                  Нажми, чтобы показать пиньинь и перевод
                </p>
              ) : (
                <div className="mt-6 space-y-2 border-t border-border-subtle pt-6 text-left">
                  {current.pinyin ? (
                    <p className="text-lg font-medium text-primary">{current.pinyin}</p>
                  ) : (
                    <p className="text-sm text-secondary">Пиньинь не указан</p>
                  )}
                  <p className="text-base text-secondary">{current.meaning}</p>
                </div>
              )}
            </button>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={goPrev}
                disabled={index <= 0}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-control border border-border-subtle bg-elevated px-3 py-2.5 text-sm font-medium text-primary hover:bg-accent-muted/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
                Назад
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={index >= total - 1}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-control border border-border-subtle bg-elevated px-3 py-2.5 text-sm font-medium text-primary hover:bg-accent-muted/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Далее
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <p className="mt-3 text-center text-[11px] text-secondary">
              Свайп вправо — назад, влево — далее
            </p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
