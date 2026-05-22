import { useLiveQuery } from "dexie-react-hooks";
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { upsertWord } from "@/entities/dictionary/api";
import { db } from "@/entities/dictionary/db";
import type { TagMeta } from "@/entities/dictionary/model";
import { hanToPinyinToned } from "@/shared/lib/hanPinyin";
import { ChevronLeft, X } from "lucide-react";

const EMPTY_METAS: TagMeta[] = [];

function normalizeTagInput(raw: string): string[] {
  return raw
    .split(/[,，]/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AddWordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const prefillApplied = useRef(false);

  const metas = useLiveQuery(() => db.tagMeta.toArray(), []) ?? EMPTY_METAS;

  const [han, setHan] = useState("");
  const [pinyin, setPinyin] = useState("");
  const [meaning, setMeaning] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pinyinEditedByUser = useRef(false);

  useEffect(() => {
    if (prefillApplied.current) return;
    const t = params.get("tag")?.trim();
    if (!t) return;
    prefillApplied.current = true;
    setTags((prev) => (prev.includes(t) ? prev : [t]));
  }, [params]);

  const sortedTags = useMemo(
    () => [...metas].sort((a, b) => b.usageCount - a.usageCount || a.tag.localeCompare(b.tag)),
    [metas]
  );

  const availablePool = useMemo(
    () => sortedTags.map((m) => m.tag).filter((t) => !tags.includes(t)),
    [sortedTags, tags]
  );

  const draftLower = tagDraft.trim().toLowerCase();
  const matchingTags = useMemo(() => {
    if (!draftLower) return [];
    return availablePool.filter((t) => t.toLowerCase().includes(draftLower)).slice(0, 16);
  }, [availablePool, draftLower]);

  const popularTags = useMemo(() => availablePool.slice(0, 20), [availablePool]);

  const addTag = useCallback((raw: string) => {
    const t = raw.trim();
    if (!t) return;
    setTags((prev) => {
      if (prev.includes(t)) return prev;
      return [...prev, t];
    });
    setTagDraft("");
  }, []);

  const commitDraft = useCallback(() => {
    const parts = normalizeTagInput(tagDraft);
    if (parts.length === 0) return;
    setTags((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.includes(p)) next.push(p);
      }
      return next;
    });
    setTagDraft("");
  }, [tagDraft]);

  const removeTag = (t: string) => {
    setTags((prev) => prev.filter((x) => x !== t));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (tags.length === 0) {
      setError("Добавьте хотя бы один тег.");
      return;
    }
    setBusy(true);
    try {
      await upsertWord({ han, pinyin: pinyin || undefined, meaning, tags });
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось сохранить.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full bg-canvas pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1 rounded-control px-2 py-2 text-sm text-secondary hover:bg-accent-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
          Назад
        </Link>
        <h1 className="text-lg font-semibold text-primary">Новое слово</h1>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        <form className="space-y-4 rounded-card border border-border-subtle bg-surface p-5 shadow-card" onSubmit={onSubmit}>
          <div>
            <label className="block text-sm font-medium text-primary" htmlFor="han">
              Иероглифы
            </label>
            <input
              id="han"
              className="mt-1 w-full rounded-control border border-border-subtle bg-elevated px-3 py-2 font-han text-lg text-han focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              value={han}
              onChange={(e) => {
                const v = e.target.value;
                setHan(v);
                if (!pinyinEditedByUser.current) {
                  setPinyin(hanToPinyinToned(v));
                }
              }}
              required
              autoComplete="off"
            />
            <p className="mt-1 text-xs text-secondary">
              Пиньинь подставляется автоматически; при необходимости отредактируйте поле ниже.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-primary" htmlFor="pinyin">
              Пиньинь <span className="text-secondary">(можно изменить)</span>
            </label>
            <input
              id="pinyin"
              className="mt-1 w-full rounded-control border border-border-subtle bg-elevated px-3 py-2 text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              value={pinyin}
              onChange={(e) => {
                pinyinEditedByUser.current = true;
                setPinyin(e.target.value);
              }}
              autoComplete="off"
              placeholder="nǐ hǎo"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-primary" htmlFor="meaning">
              Перевод
            </label>
            <textarea
              id="meaning"
              className="mt-1 min-h-[5rem] w-full rounded-control border border-border-subtle bg-elevated px-3 py-2 text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-primary" htmlFor="tagDraft">
              Теги (колоды)
            </label>
            <div className="mt-2 flex min-h-[2.5rem] flex-wrap gap-2 rounded-control border border-border-subtle bg-elevated px-2 py-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full bg-accent-muted/40 px-2.5 py-1 text-xs font-medium text-primary"
                >
                  #{t}
                  <button
                    type="button"
                    className="rounded-full p-0.5 hover:bg-accent-muted/60"
                    onClick={() => removeTag(t)}
                    aria-label={`Удалить тег ${t}`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </span>
              ))}
              <input
                id="tagDraft"
                className="min-w-[8rem] flex-1 border-0 bg-transparent px-1 py-1 text-sm text-primary outline-none placeholder:text-secondary"
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitDraft();
                  }
                }}
                onBlur={() => {
                  if (tagDraft.trim()) commitDraft();
                }}
                placeholder="введите тег и Enter"
                autoComplete="off"
              />
            </div>
            <p className="mt-1 text-xs text-secondary">
              Теги создают колоды. Подсказки как в хэштегах — вводите часть названия или выберите снизу.
            </p>

            {draftLower ? (
              <div className="mt-3">
                <p className="mb-1.5 text-xs font-medium text-secondary">Подходят</p>
                {matchingTags.length === 0 ? (
                  <p className="text-xs text-secondary">Нет совпадений — после ввода нажмите Enter, тег создастся.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {matchingTags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:border-accent hover:bg-accent-muted/20"
                        onClick={() => addTag(t)}
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-secondary">Популярные теги</p>
              {popularTags.length === 0 ? (
                <p className="text-xs text-secondary">Пока нет сохранённых тегов — введите новый и Enter.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:border-accent hover:bg-accent-muted/20"
                      onClick={() => addTag(t)}
                    >
                      #{t}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-control bg-accent py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {busy ? "Сохранение…" : "Сохранить слово"}
          </button>
        </form>
      </main>
    </div>
  );
}
