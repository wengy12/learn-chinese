import { db } from "./db";
import type { TagMeta, Word, WordId } from "./model";

/** Палитра для меток колод (главный экран + выбор цвета). */
export const TAG_COLOR_PRESETS = [
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#059669",
  "#0d9488",
  "#ca8a04",
  "#64748b",
] as const;

function pickColorForTag(tag: string, index: number): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = (hash + tag.charCodeAt(i) * (i + 1)) % 997;
  return TAG_COLOR_PRESETS[(hash + index) % TAG_COLOR_PRESETS.length];
}

export async function getWord(id: WordId): Promise<Word | undefined> {
  return db.words.get(id);
}

export async function listWords(): Promise<Word[]> {
  return db.words.orderBy("createdAt").reverse().toArray();
}

/** In-memory filter for UI (tag-driven “folders”). */
export function filterWordsByTag(words: Word[], tag: "all" | string): Word[] {
  const list =
    tag === "all" ? [...words] : words.filter((w) => w.tags.includes(tag));
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export async function listAllTagMeta(): Promise<TagMeta[]> {
  return db.tagMeta.toArray();
}

export type TagFolderRow = {
  tag: string;
  totalWords: number;
  color?: string;
  usageCount: number;
};

export function buildTagFolderRows(words: Word[], metas: TagMeta[]): TagFolderRow[] {
  const metaByTag = new Map(metas.map((m) => [m.tag, m]));
  const byTag = new Map<string, number>();

  for (const w of words) {
    for (const t of w.tags) {
      byTag.set(t, (byTag.get(t) ?? 0) + 1);
    }
  }

  const rows: TagFolderRow[] = [...byTag.entries()].map(([tag, total]) => {
    const m = metaByTag.get(tag);
    return {
      tag,
      totalWords: total,
      color: m?.color,
      usageCount: m?.usageCount ?? total,
    };
  });

  rows.sort((a, b) => b.usageCount - a.usageCount || a.tag.localeCompare(b.tag));
  return rows;
}

async function ensureTagMeta(tags: string[]): Promise<void> {
  const now = Date.now();
  let i = 0;
  await db.transaction("rw", db.tagMeta, async () => {
    for (const tag of tags) {
      const existing = await db.tagMeta.get(tag);
      if (!existing) {
        await db.tagMeta.add({
          tag,
          color: pickColorForTag(tag, i++),
          usageCount: 0,
          createdAt: now,
        });
      }
    }
  });
}

async function applyTagUsageDelta(prev: string[], next: string[]): Promise<void> {
  const prevSet = new Set(prev);
  const nextSet = new Set(next);
  const added = [...nextSet].filter((t) => !prevSet.has(t));
  const removed = [...prevSet].filter((t) => !nextSet.has(t));

  await db.transaction("rw", db.tagMeta, async () => {
    for (const t of added) {
      const row = await db.tagMeta.get(t);
      if (row) await db.tagMeta.update(t, { usageCount: row.usageCount + 1 });
    }
    for (const t of removed) {
      const row = await db.tagMeta.get(t);
      if (row && row.usageCount > 0) await db.tagMeta.update(t, { usageCount: row.usageCount - 1 });
    }
  });
}

export interface UpsertWordInput {
  id?: WordId;
  han: string;
  pinyin?: string;
  meaning: string;
  tags: string[];
}

function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const t = raw.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

/** New words: box 0 (never successfully reviewed), due immediately. */
export function newWordDefaults(): Pick<Word, "leitnerBox" | "nextReviewAt" | "correctCount" | "incorrectCount"> {
  const now = Date.now();
  return {
    leitnerBox: 0,
    nextReviewAt: now,
    correctCount: 0,
    incorrectCount: 0,
  };
}

export async function upsertWord(input: UpsertWordInput): Promise<WordId> {
  const tags = normalizeTags(input.tags);
  if (tags.length === 0) throw new Error("Нужен хотя бы один тег.");

  const now = Date.now();
  await ensureTagMeta(tags);

  if (input.id) {
    const prev = await db.words.get(input.id);
    if (!prev) throw new Error("Слово не найдено.");
    await applyTagUsageDelta(prev.tags, tags);
    await db.words.update(input.id, {
      han: input.han.trim(),
      pinyin: input.pinyin?.trim() || undefined,
      meaning: input.meaning.trim(),
      tags,
      updatedAt: now,
    });
    return input.id;
  }

  await applyTagUsageDelta([], tags);
  const id = crypto.randomUUID();
  const defaults = newWordDefaults();
  const row: Word = {
    id,
    tags,
    han: input.han.trim(),
    pinyin: input.pinyin?.trim() || undefined,
    meaning: input.meaning.trim(),
    createdAt: now,
    updatedAt: now,
    ...defaults,
  };
  await db.words.add(row);
  return id;
}

export async function deleteWord(id: WordId): Promise<void> {
  const prev = await db.words.get(id);
  if (!prev) return;
  await applyTagUsageDelta(prev.tags, []);
  await db.words.delete(id);
}

export async function updateTagMetaColor(tag: string, color: string): Promise<void> {
  const existing = await db.tagMeta.get(tag);
  const now = Date.now();
  if (existing) {
    await db.tagMeta.update(tag, { color });
  } else {
    await db.tagMeta.add({
      tag,
      color,
      usageCount: 0,
      createdAt: now,
    });
  }
}

export async function renameTagEverywhere(from: string, to: string): Promise<void> {
  const trimmed = to.trim();
  if (!trimmed || from === trimmed) return;

  await db.transaction("rw", db.words, db.tagMeta, async () => {
    const words = await db.words.filter((w) => w.tags.includes(from)).toArray();
    for (const w of words) {
      const tags = w.tags.map((t) => (t === from ? trimmed : t));
      const uniq = normalizeTags(tags);
      await db.words.update(w.id, { tags: uniq, updatedAt: Date.now() });
    }
    const oldMeta = await db.tagMeta.get(from);
    await db.tagMeta.delete(from);
    const dest = await db.tagMeta.get(trimmed);
    if (dest) {
      await db.tagMeta.update(trimmed, {
        usageCount: (dest.usageCount ?? 0) + (oldMeta?.usageCount ?? 0),
        color: dest.color ?? oldMeta?.color,
      });
    } else if (oldMeta) {
      await db.tagMeta.put({ ...oldMeta, tag: trimmed });
    }
  });
}
