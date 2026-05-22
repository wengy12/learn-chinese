import { upsertWord, type UpsertWordInput } from "./api";
import { db } from "./db";

/**
 * Starter vocabulary across several tag “folders”. Only runs when the DB has zero words.
 */
const DEMO_WORDS: UpsertWordInput[] = [
  { han: "你好", pinyin: "nǐ hǎo", meaning: "hello", tags: ["HSK1", "приветствия"] },
  { han: "谢谢", pinyin: "xièxie", meaning: "thank you", tags: ["HSK1"] },
  { han: "再见", pinyin: "zàijiàn", meaning: "goodbye", tags: ["HSK1", "приветствия"] },
  { han: "我", pinyin: "wǒ", meaning: "I, me", tags: ["HSK1", "местоимения"] },
  { han: "你", pinyin: "nǐ", meaning: "you (singular)", tags: ["HSK1", "местоимения"] },
  { han: "他", pinyin: "tā", meaning: "he, him", tags: ["HSK1", "местоимения"] },
  { han: "她", pinyin: "tā", meaning: "she, her", tags: ["HSK1", "местоимения"] },
  { han: "我们", pinyin: "wǒmen", meaning: "we, us", tags: ["HSK1", "местоимения"] },
  { han: "吃", pinyin: "chī", meaning: "to eat", tags: ["HSK1", "глаголы"] },
  { han: "喝", pinyin: "hē", meaning: "to drink", tags: ["HSK1", "глаголы"] },
  { han: "水", pinyin: "shuǐ", meaning: "water", tags: ["HSK1", "еда"] },
  { han: "饭", pinyin: "fàn", meaning: "rice; meal", tags: ["HSK1", "еда"] },
  { han: "飞机", pinyin: "fēijī", meaning: "airplane", tags: ["HSK2", "путешествия"] },
  { han: "火车", pinyin: "huǒchē", meaning: "train", tags: ["HSK2", "путешествия"] },
  { han: "酒店", pinyin: "jiǔdiàn", meaning: "hotel", tags: ["HSK2", "путешествия"] },
  { han: "票", pinyin: "piào", meaning: "ticket", tags: ["HSK2", "путешествия"] },
  { han: "今天", pinyin: "jīntiān", meaning: "today", tags: ["HSK2", "время"] },
  { han: "明天", pinyin: "míngtiān", meaning: "tomorrow", tags: ["HSK2", "время"] },
  { han: "昨天", pinyin: "zuótiān", meaning: "yesterday", tags: ["HSK2", "время"] },
  { han: "学习", pinyin: "xuéxí", meaning: "to study", tags: ["HSK2", "глаголы"] },
  { han: "工作", pinyin: "gōngzuò", meaning: "work; to work", tags: ["HSK2", "глаголы"] },
  { han: "朋友", pinyin: "péngyou", meaning: "friend", tags: ["HSK2"] },
  { han: "家", pinyin: "jiā", meaning: "home, family", tags: ["HSK1"] },
  { han: "学校", pinyin: "xuéxiào", meaning: "school", tags: ["HSK2"] },
];

/** @returns true if demo rows were inserted */
export async function seedDemoWordsIfDatabaseEmpty(): Promise<boolean> {
  const count = await db.words.count();
  if (count > 0) return false;
  for (const row of DEMO_WORDS) {
    await upsertWord(row);
  }
  return true;
}

/** Adds demo words whose hanzi are not yet in the DB (safe to click multiple times). */
export async function appendDemoWordsMissing(): Promise<number> {
  const existing = await db.words.toArray();
  const hanSet = new Set(existing.map((w) => w.han.trim()));
  let added = 0;
  for (const row of DEMO_WORDS) {
    const han = row.han.trim();
    if (hanSet.has(han)) continue;
    await upsertWord(row);
    hanSet.add(han);
    added++;
  }
  return added;
}
