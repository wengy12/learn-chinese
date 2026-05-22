import type { Word } from "@/entities/dictionary/model";

/**
 * User self-grade after revealing the answer.
 * `know` / `dontknow` are test-mode aliases: same Leitner math as `easy` / `again`.
 */
export type ReviewGrade = "again" | "hard" | "easy" | "know" | "dontknow";

type LeitnerGrade = "again" | "hard" | "easy";

function resolveLeitnerGrade(grade: ReviewGrade): LeitnerGrade {
  if (grade === "know") return "easy";
  if (grade === "dontknow") return "again";
  return grade;
}

const MIN_MS = 60_000;
const HOUR_MS = 60 * MIN_MS;
const DAY_MS = 24 * HOUR_MS;

function clampBox(n: number): number {
  return Math.max(0, Math.min(6, Math.floor(n)));
}

/** Next review timestamp after an "easy" recall from `box` (1..6). */
function nextReviewAfterEasy(box: number, nowMs: number): number {
  const b = Math.min(6, Math.max(1, box));
  switch (b) {
    case 1:
      return nowMs + 10 * MIN_MS;
    case 2:
      return nowMs + HOUR_MS;
    case 3:
      return nowMs + 8 * HOUR_MS;
    case 4:
      return nowMs + DAY_MS;
    case 5:
      return nowMs + 3 * DAY_MS;
    case 6:
      return nowMs + 7 * DAY_MS;
    default:
      return nowMs + DAY_MS;
  }
}

export type ReviewResultPatch = Pick<
  Word,
  "leitnerBox" | "nextReviewAt" | "lastReviewedAt" | "correctCount" | "incorrectCount" | "updatedAt"
>;

/**
 * Applies a Leitner-style review: updates box, scheduling, and correct/incorrect tallies.
 * Caller persists with `db.words.update(id, patch)`.
 */
export function processReview(word: Word, grade: ReviewGrade, nowMs: number): ReviewResultPatch {
  const resolved = resolveLeitnerGrade(grade);
  const box = clampBox(word.leitnerBox);

  if (resolved === "again") {
    return {
      leitnerBox: 0,
      nextReviewAt: nowMs + MIN_MS,
      lastReviewedAt: nowMs,
      incorrectCount: word.incorrectCount + 1,
      correctCount: word.correctCount,
      updatedAt: nowMs,
    };
  }

  const correctCount = word.correctCount + 1;

  if (resolved === "hard") {
    const newBox = Math.max(0, box - 1);
    const refBox = Math.max(1, newBox);
    const easySpan = nextReviewAfterEasy(refBox, nowMs) - nowMs;
    const nextReviewAt = nowMs + Math.max(5 * MIN_MS, Math.floor(easySpan / 2));
    return {
      leitnerBox: newBox,
      nextReviewAt,
      lastReviewedAt: nowMs,
      correctCount,
      incorrectCount: word.incorrectCount,
      updatedAt: nowMs,
    };
  }

  const newBox = box === 0 ? 1 : Math.min(6, box + 1);
  return {
    leitnerBox: newBox,
    nextReviewAt: nextReviewAfterEasy(newBox, nowMs),
    lastReviewedAt: nowMs,
    correctCount,
    incorrectCount: word.incorrectCount,
    updatedAt: nowMs,
  };
}
