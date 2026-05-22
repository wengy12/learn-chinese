/**
 * Domain types and table identifiers for the local dictionary.
 * Folders in the UI are derived from `tags` + `tagMeta` (see docs/IMPLEMENTATION_PLAN.md).
 */

export type WordId = string;

/** Stats shown on the answer side; persisted with the word. */
export interface WordStats {
  correctCount: number;
  incorrectCount: number;
}

export interface Word extends WordStats {
  id: WordId;
  /** Non-empty for a word to appear in tag “folders” (enforced in forms). */
  tags: string[];
  han: string;
  pinyin?: string;
  meaning: string;
  createdAt: number;
  updatedAt: number;
  /**
   * Leitner box index (spaced repetition).
   * `0` = new / failed; `1`–`6` = active boxes.
   */
  leitnerBox: number;
  /** Unix ms — next review time when repetition is enabled. */
  nextReviewAt: number;
  lastReviewedAt?: number;
}

export interface TagMeta {
  /** Primary key — tag text / “folder” name */
  tag: string;
  color?: string;
  /** Higher = more popular; drives default sort on home. */
  usageCount: number;
  sortOrder?: number;
  createdAt: number;
}

export const TABLES = {
  words: "words",
  tagMeta: "tagMeta",
} as const;
