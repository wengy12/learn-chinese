import { pinyin } from "pinyin-pro";

/**
 * Грубая автоподстановка пиньиня с тонами по иероглифам (локально, без API).
 * Редкие чтения и имена собственные могут отличаться от ожидаемых.
 */
export function hanToPinyinToned(text: string): string {
  const t = text.trim();
  if (!t) return "";
  try {
    return pinyin(t, {
      toneType: "symbol",
      type: "string",
      nonZh: "consecutive",
    }).trim();
  } catch {
    return "";
  }
}
