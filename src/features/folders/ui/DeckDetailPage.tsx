import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, ChevronLeft } from "lucide-react";
import { filterWordsByTag, TAG_COLOR_PRESETS, updateTagMetaColor } from "@/entities/dictionary/api";
import { db } from "@/entities/dictionary/db";
import type { TagMeta, Word } from "@/entities/dictionary/model";
import { parseDeckTagParam } from "@/shared/lib/deckTagRoute";
import { LearnOrTestDialog } from "@/shared/ui/LearnOrTestDialog";

const EMPTY_WORDS: Word[] = [];
const EMPTY_METAS: TagMeta[] = [];

export function DeckDetailPage() {
  const { tag: tagParam } = useParams<{ tag: string }>();
  const tag = parseDeckTagParam(tagParam);
  const navigate = useNavigate();
  const [colorBusy, setColorBusy] = useState(false);
  const [learnChooserOpen, setLearnChooserOpen] = useState(false);

  const words = useLiveQuery(() => db.words.toArray(), []) ?? EMPTY_WORDS;
  const metas = useLiveQuery(() => db.tagMeta.toArray(), []) ?? EMPTY_METAS;

  const inDeck = filterWordsByTag(words, tag);
  const meta = tag === "all" ? undefined : metas.find((m) => m.tag === tag);

  const title = tag === "all" ? "Все слова" : tag;
  const subtitle =
    tag === "all" ? `${inDeck.length} слов во всех колодах` : `${inDeck.length} слов в этой колоде`;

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
              <h1 className="truncate text-lg font-semibold text-primary">{title}</h1>
            </div>
            <p className="truncate text-xs text-secondary">{subtitle}</p>
          </div>
          {inDeck.length > 0 ? (
            <button
              type="button"
              onClick={() => setLearnChooserOpen(true)}
              className="shrink-0 rounded-control bg-accent px-3 py-2 text-xs font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Учить
            </button>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-3 py-4">
        {tag !== "all" ? (
          <section className="mb-4 rounded-card border border-border-subtle bg-surface p-4 shadow-card">
            <p className="text-sm font-medium text-primary">Цвет метки</p>
            <p className="mt-1 text-xs text-secondary">
              Кружок у этой колоды на главном экране. Ниже — готовые цвета или свой в палитре.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap gap-2">
                {TAG_COLOR_PRESETS.map((hex) => {
                  const active = (meta?.color ?? "").toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      disabled={colorBusy}
                      title={hex}
                      onClick={() => {
                        setColorBusy(true);
                        void updateTagMetaColor(tag, hex).finally(() => setColorBusy(false));
                      }}
                      className={`h-9 w-9 shrink-0 rounded-full border-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        active ? "border-primary ring-2 ring-accent/40" : "border-white/30 dark:border-black/20"
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Цвет ${hex}`}
                    />
                  );
                })}
              </div>
              <label className="flex items-center gap-2 text-xs text-secondary">
                <span className="whitespace-nowrap">Свой цвет</span>
                <input
                  type="color"
                  className="h-9 w-12 cursor-pointer rounded-control border border-border-subtle bg-elevated p-0.5"
                  value={meta?.color && /^#[0-9a-fA-F]{6}$/.test(meta.color) ? meta.color : "#64748b"}
                  onChange={(e) => {
                    setColorBusy(true);
                    void updateTagMetaColor(tag, e.target.value).finally(() => setColorBusy(false));
                  }}
                  disabled={colorBusy}
                  aria-label="Выбрать цвет из палитры"
                />
              </label>
            </div>
          </section>
        ) : null}

        {inDeck.length === 0 ? (
          <p className="rounded-card border border-dashed border-border-subtle bg-surface p-6 text-center text-sm text-secondary shadow-card">
            В этой колоде пока нет слов.
          </p>
        ) : (
          <ul className="divide-y divide-border-subtle overflow-hidden rounded-card border border-border-subtle bg-surface shadow-card">
            {inDeck.map((w) => (
              <li key={w.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-han text-2xl font-semibold text-han">{w.han}</p>
                </div>
                {w.pinyin ? <p className="mt-1 text-sm text-primary">{w.pinyin}</p> : null}
                <p className="mt-0.5 text-sm text-secondary">{w.meaning}</p>
                <p className="mt-2 text-[11px] text-secondary">
                  {w.tags.join(" · ")} · ✓{w.correctCount} · ✗{w.incorrectCount}
                </p>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-4 text-center text-xs text-secondary">
          Добавить слово с этим тегом —{" "}
        <Link
          to={tag === "all" ? "/add" : `/add?tag=${encodeURIComponent(tag)}`}
          className="font-medium text-accent underline-offset-2 hover:underline"
        >
          форма «Добавить»
        </Link>
          .
        </p>
      </main>

      <LearnOrTestDialog
        open={learnChooserOpen}
        onClose={() => setLearnChooserOpen(false)}
        tag={tag}
      />
    </div>
  );
}
