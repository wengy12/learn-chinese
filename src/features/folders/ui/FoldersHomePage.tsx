import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ChevronRight, Layers, LogOut } from "lucide-react";
import { appendDemoWordsMissing } from "@/entities/dictionary/seedDemo";
import { buildTagFolderRows } from "@/entities/dictionary/api";
import { db } from "@/entities/dictionary/db";
import type { TagMeta, Word } from "@/entities/dictionary/model";
import { useAuth } from "@/features/auth/model/useAuth";
import { Fab } from "@/shared/ui/Fab";
import { LearnOrTestDialog } from "@/shared/ui/LearnOrTestDialog";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

const EMPTY_WORDS: Word[] = [];
const EMPTY_METAS: TagMeta[] = [];

export function FoldersHomePage() {
  const { user, loading: authLoading, logout } = useAuth();
  const words = useLiveQuery(() => db.words.toArray(), []) ?? EMPTY_WORDS;
  const metas = useLiveQuery(() => db.tagMeta.toArray(), []) ?? EMPTY_METAS;
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoMsg, setDemoMsg] = useState<string | null>(null);
  const [learnChooserTag, setLearnChooserTag] = useState<string | null>(null);

  const rows = useMemo(() => buildTagFolderRows(words, metas), [words, metas]);

  const empty = rows.length === 0;

  return (
    <div className="min-h-full bg-canvas pb-24 pt-[env(safe-area-inset-top)]">
      <header className="border-b border-border-subtle px-4 py-4">
        <div className="mx-auto flex max-w-lg flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Layers className="h-7 w-7 shrink-0 text-accent" aria-hidden />
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-primary">Колоды</h1>
              {demoMsg ? <p className="mt-1 text-xs text-success">{demoMsg}</p> : null}
            </div>
          </div>
          <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
            {!authLoading && user ? (
              <div className="flex max-w-full min-w-0 items-center gap-2 rounded-control border border-border-subtle bg-surface/80 px-2 py-1">
                <span className="min-w-0 truncate text-xs text-secondary" title={user.email}>
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-control border border-border-subtle px-2 py-1 text-xs font-medium text-primary hover:bg-accent-muted/30"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden />
                  Выйти
                </button>
              </div>
            ) : !authLoading ? (
              <Link
                to="/login"
                className="rounded-control border border-border-subtle px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent-muted/30"
              >
                Войти
              </Link>
            ) : null}
            <ThemeToggle />
            <button
              type="button"
              disabled={demoBusy}
              onClick={() => {
                setDemoMsg(null);
                setDemoBusy(true);
                void appendDemoWordsMissing()
                  .then((n) => {
                    setDemoMsg(
                      n === 0 ? "Демо уже было — новых иероглифов не добавлено." : `Добавлено слов: ${n}.`
                    );
                  })
                  .catch(() => setDemoMsg("Не удалось загрузить демо."))
                  .finally(() => setDemoBusy(false));
              }}
              className="rounded-control border border-border-subtle px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent-muted/30 disabled:opacity-50"
            >
              {demoBusy ? "…" : "Демо +"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-3 py-3">
        {empty ? (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-card border border-dashed border-border-subtle bg-surface p-8 text-center shadow-card">
            <BookOpen className="h-10 w-10 text-warning" aria-hidden />
            <div>
              <p className="text-lg font-semibold text-primary">Пока нет слов</p>
              <p className="mt-1 text-sm text-secondary">Добавьте слово — появится первая колода по тегу.</p>
            </div>
            <Link
              to="/add"
              className="rounded-control bg-accent px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Добавить слово
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle overflow-hidden rounded-card border border-border-subtle bg-surface shadow-card">
            <li className="flex min-w-0 items-stretch">
              <Link
                to="/deck/all"
                className="deck-folder-row flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 hover:bg-accent-muted/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                style={{ ["--deck-color" as string]: "#2563eb" }}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 self-center rounded-full bg-accent"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-primary">Все теги</p>
                  <p className="mt-0.5 text-xs text-secondary">
                    <span className="font-semibold tabular-nums text-primary">{words.length}</span> слов
                    <span className="text-secondary"> — все колоды</span>
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-secondary" aria-hidden />
              </Link>
              {words.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setLearnChooserTag("all")}
                  className="inline-flex w-[4.75rem] shrink-0 items-center justify-center self-stretch border-l border-border-subtle bg-surface px-2 py-2.5 text-xs font-semibold text-accent hover:bg-accent-muted/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent sm:w-[5.25rem]"
                >
                  Учить
                </button>
              ) : null}
            </li>
            {rows.map((r) => (
              <li key={r.tag} className="flex min-w-0 items-stretch">
                <Link
                  to={`/deck/${encodeURIComponent(r.tag)}`}
                  className="deck-folder-row flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 hover:bg-accent-muted/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                  style={{
                    ["--deck-color" as string]: r.color && /^#[0-9a-fA-F]{6}$/i.test(r.color) ? r.color : "#64748b",
                  }}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 self-center rounded-full ring-1 ring-black/10 dark:ring-white/15"
                    style={{ backgroundColor: r.color ?? "#64748b" }}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-primary">{r.tag}</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      <span className="font-semibold tabular-nums text-primary">{r.totalWords}</span> слов
                      <span className="text-secondary"> — открыть колоду</span>
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 self-center text-secondary" aria-hidden />
                </Link>
                {r.totalWords > 0 ? (
                  <button
                    type="button"
                    onClick={() => setLearnChooserTag(r.tag)}
                    className="inline-flex w-[4.75rem] shrink-0 items-center justify-center self-stretch border-l border-border-subtle bg-surface px-2 py-2.5 text-xs font-semibold text-accent hover:bg-accent-muted/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent sm:w-[5.25rem]"
                  >
                    Учить
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </main>

      {!empty ? <Fab to="/add" label="Добавить слово" /> : null}

      <LearnOrTestDialog
        open={learnChooserTag !== null}
        onClose={() => setLearnChooserTag(null)}
        tag={learnChooserTag ?? "all"}
      />
    </div>
  );
}
