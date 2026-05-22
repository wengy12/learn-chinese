import Dexie, { type Table } from "dexie";
import type { TagMeta, Word } from "./model";

/**
 * IndexedDB schema. Version bumps must include Dexie upgrade migrations.
 * v1: words + tagMeta; tag-driven folders only (no legacy `folders` table).
 */
export class LearnChineseDB extends Dexie {
  words!: Table<Word, string>;
  tagMeta!: Table<TagMeta, string>;

  constructor() {
    super("learn-chinese");
    this.version(1).stores({
      words: "id, nextReviewAt, han, *tags",
      tagMeta: "tag, usageCount, createdAt",
    });
  }
}

export const db = new LearnChineseDB();
