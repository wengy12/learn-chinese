import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BookOpen, ChevronLeft, Eye } from "lucide-react";
import { filterWordsByTag } from "@/entities/dictionary/api";
import { db } from "@/entities/dictionary/db";
import type { TagMeta, Word } from "@/entities/dictionary/model";
import { processReview, type ReviewGrade } from "@/entities/study/spacedRepetitionService";
import { parseDeckTagParam } from "@/shared/lib/deckTagRoute";

const EMPTY_WORDS: Word[] = [];
const EMPTY_METAS: TagMeta[] = [];

const SWIPE_THRESHOLD_PX = 72;
const SWIPE_ANGLE_LOCK_PX = 12;
const SWIPE_MAX_DRAG_PX = 140;
const SWIPE_EXIT_PX = 420;
const SWIPE_EXIT_MS = 200;

export function TestSessionPage() {
  const { tag: tagParam } = useParams<{ tag: string }>();
  const tag = parseDeckTagParam(tagParam);
  const navigate = useNavigate();

  const words = useLiveQuery(() => db.words.toArray(), []) ?? EMPTY_WORDS;
  const metas = useLiveQuery(() => db.tagMeta.toArray(), []) ?? EMPTY_METAS;

  const meta = tag === "all" ? undefined : metas.find((m) => m.tag === tag);

  const deckWords = useMemo(() => filterWordsByTag(words, tag), [words, tag]);

  const [queue, setQueue] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragFollowMode, setDragFollowMode] = useState(false);
  const prevTagRef = useRef(tag);
  const swipeExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** True while a committed swipe is animating out before `onGrade` runs. */
  const swipeExitPendingRef = useRef(false);
  /** When true, queue is empty because the user finished the session — do not auto-refill from `deckWords`. */
  const sessionFinishedRef = useRef(false);
  /** Deck size at session start (denominator for «карточка N из M»); `queue.length` shrinks on «знаю». */
  const sessionTotalRef = useRef(0);

  useEffect(() => {
    if (prevTagRef.current !== tag) {
      prevTagRef.current = tag;
      sessionFinishedRef.current = false;
      const initial = filterWordsByTag(words, tag);
      sessionTotalRef.current = initial.length;
      setQueue(initial);
      setIndex(0);
      setRevealed(false);
      return;
    }
    setQueue((q) => {
      if (q.length > 0) return q;
      if (sessionFinishedRef.current) return q;
      const nq = filterWordsByTag(words, tag);
      sessionTotalRef.current = nq.length;
      return nq;
    });
  }, [tag, words]);

  const title = tag === "all" ? "Все слова" : tag;
  const total = queue.length;
  const sessionTotal = sessionTotalRef.current;
  const cardOrdinal =
    sessionTotal > 0 && total > 0 ? sessionTotal - total + index + 1 : index + 1;
  const emptyDeck = deckWords.length === 0;
  const sessionComplete = !emptyDeck && total === 0 && sessionFinishedRef.current;
  const current = total > 0 ? queue[Math.min(index, total - 1)] : undefined;

  useEffect(() => {
    if (total === 0) return;
    setIndex((i) => Math.min(i, total - 1));
  }, [total]);

  const onGrade = useCallback(
    async (grade: ReviewGrade) => {
      const cur = queue[index];
      if (!cur || grading) {
        swipeExitPendingRef.current = false;
        return;
      }
      setGrading(true);
      const nowMs = Date.now();
      const patch = processReview(cur, grade, nowMs);
      try {
        await db.words.update(cur.id, patch);
        const updated: Word = { ...cur, ...patch };
        let nextQueue: Word[];
        if (grade === "again" || grade === "dontknow") {
          nextQueue = [...queue.slice(0, index), ...queue.slice(index + 1), updated];
        } else {
          nextQueue = [...queue.slice(0, index), ...queue.slice(index + 1)];
        }
        const nextLen = nextQueue.length;
        if (nextLen === 0) sessionFinishedRef.current = true;
        const nextIndex = nextLen === 0 ? 0 : Math.min(index, nextLen - 1);
        setQueue(nextQueue);
        setIndex(nextIndex);
        setRevealed(false);
      } finally {
        swipeExitPendingRef.current = false;
        setGrading(false);
      }
    },
    [queue, index, grading]
  );

  const cardSwipeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDragX(0);
    setDragFollowMode(false);
    swipeExitPendingRef.current = false;
    if (swipeExitTimerRef.current) {
      clearTimeout(swipeExitTimerRef.current);
      swipeExitTimerRef.current = null;
    }
  }, [current?.id]);

  useEffect(() => {
    if (!revealed || !current) return;
    const el = cardSwipeRef.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;
    let horizontalIntent = false;
    let activePointerId: number | null = null;

    const clearExitTimer = () => {
      if (swipeExitTimerRef.current) {
        clearTimeout(swipeExitTimerRef.current);
        swipeExitTimerRef.current = null;
      }
    };

    const reset = () => {
      tracking = false;
      horizontalIntent = false;
      activePointerId = null;
      setDragFollowMode(false);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (grading || swipeExitPendingRef.current) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      tracking = true;
      horizontalIntent = false;
      activePointerId = e.pointerId;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!tracking || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!horizontalIntent) {
        if (Math.abs(dx) >= SWIPE_ANGLE_LOCK_PX && Math.abs(dx) > Math.abs(dy) * 1.15) {
          horizontalIntent = true;
          setDragFollowMode(true);
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            /* already captured or unsupported */
          }
        } else if (Math.abs(dy) >= SWIPE_ANGLE_LOCK_PX && Math.abs(dy) > Math.abs(dx) * 1.15) {
          reset();
          setDragX(0);
        }
      }
      if (horizontalIntent) {
        e.preventDefault();
        const capped = Math.max(-SWIPE_MAX_DRAG_PX, Math.min(SWIPE_MAX_DRAG_PX, dx));
        setDragX(capped);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!tracking || e.pointerId !== activePointerId) return;
      if (horizontalIntent) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        const dx = e.clientX - startX;
        setDragFollowMode(false);
        if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
          const sign = dx > 0 ? 1 : -1;
          setDragX(sign * SWIPE_EXIT_PX);
          const grade = dx > 0 ? "know" : "dontknow";
          swipeExitPendingRef.current = true;
          swipeExitTimerRef.current = setTimeout(() => {
            swipeExitTimerRef.current = null;
            void onGrade(grade);
          }, SWIPE_EXIT_MS);
        } else {
          setDragX(0);
        }
      }
      reset();
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerId === activePointerId && horizontalIntent) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        setDragFollowMode(false);
        setDragX(0);
      }
      reset();
      clearExitTimer();
      swipeExitPendingRef.current = false;
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);

    return () => {
      clearExitTimer();
      swipeExitPendingRef.current = false;
      reset();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [revealed, current, grading, onGrade]);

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
              <h1 className="truncate text-lg font-semibold text-primary">Тест: {title}</h1>
            </div>
            <p className="truncate text-xs text-secondary">
              {emptyDeck
                ? "Нет слов в этой колоде"
                : sessionComplete
                  ? "Сессия завершена"
                  : total > 0
                    ? `Карточка ${cardOrdinal} из ${sessionTotal > 0 ? sessionTotal : total}`
                    : "Подготовка очереди…"}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-3 py-4">
        {emptyDeck ? (
          <p className="rounded-card border border-dashed border-border-subtle bg-surface p-6 text-center text-sm text-secondary shadow-card">
            В этой колоде пока нет слов.
          </p>
        ) : sessionComplete ? (
          <p className="rounded-card border border-dashed border-border-subtle bg-surface p-6 text-center text-sm text-secondary shadow-card">
            Все карточки этой сессии пройдены. Оценки сохранены.
          </p>
        ) : current ? (
          <div className="rounded-card border border-border-subtle bg-surface p-6 shadow-card transition-[opacity,transform] duration-150 ease-out">
            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="w-full rounded-control border border-border-subtle bg-elevated px-4 py-10 text-center transition hover:bg-accent-muted/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <p className="font-han text-5xl font-semibold text-han">{current.han}</p>
                <p className="mt-4 inline-flex items-center justify-center gap-2 text-sm text-secondary">
                  <Eye className="h-4 w-4 shrink-0" aria-hidden />
                  Нажми, чтобы показать пиньинь и перевод
                </p>
              </button>
            ) : (
              <div
                ref={cardSwipeRef}
                className={`w-full touch-pan-y select-none rounded-control border border-border-subtle bg-elevated px-4 py-10 text-center will-change-transform ${
                  dragFollowMode ? "transition-none" : "transition-[transform,opacity,box-shadow] duration-200 ease-out"
                }`}
                style={{
                  transform: `translateX(${dragX}px)`,
                  opacity: 1 - Math.min(0.1, Math.abs(dragX) / 900),
                  boxShadow:
                    dragX < -10
                      ? `inset ${Math.min(28, Math.round(-dragX / 5))}px 0 0 rgba(220, 38, 38, 0.22)`
                      : dragX > 10
                        ? `inset -${Math.min(28, Math.round(dragX / 5))}px 0 0 rgba(37, 99, 235, 0.22)`
                        : undefined,
                }}
              >
                <p className="font-han text-5xl font-semibold text-han">{current.han}</p>
                <div className="mt-6 space-y-2 border-t border-border-subtle pt-6 text-left">
                  {current.pinyin ? (
                    <p className="text-lg font-medium text-primary">{current.pinyin}</p>
                  ) : (
                    <p className="text-sm text-secondary">Пиньинь не указан</p>
                  )}
                  <p className="text-base text-secondary">{current.meaning}</p>
                </div>
              </div>
            )}

            {revealed ? (
              <>
                <div className="mt-6 flex w-full flex-row justify-between gap-3">
                  <button
                    type="button"
                    disabled={grading}
                    onClick={() => void onGrade("dontknow")}
                    className="min-h-14 min-w-0 flex-1 rounded-control bg-red-600 px-3 py-3 text-center text-base font-semibold text-white shadow-sm transition hover:bg-red-700 active:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-red-600 dark:hover:bg-red-500 dark:active:bg-red-700"
                  >
                    «Не знаю»
                  </button>
                  <button
                    type="button"
                    disabled={grading}
                    onClick={() => void onGrade("know")}
                    className="min-h-14 min-w-0 flex-1 rounded-control bg-blue-600 px-3 py-3 text-center text-base font-semibold text-white shadow-sm transition hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500 dark:active:bg-blue-700"
                  >
                    «Знаю»
                  </button>
                </div>
                <p className="mt-2 text-center text-xs text-secondary">
                  Свайп влево — не знаю, вправо — знаю
                </p>
              </>
            ) : null}
            <p className="mt-3 text-center text-[11px] text-secondary">
              {revealed
                ? "«Не знаю» вернёт карточку в конец очереди этой сессии."
                : "Переверните карточку, затем нажмите «Знаю» или «Не знаю»."}
            </p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
