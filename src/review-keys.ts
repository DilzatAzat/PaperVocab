import type { ReviewRating } from "./types";

export type ReviewKeyAction = { type: "reveal" } | { type: "rate"; rating: ReviewRating } | null;

/** Four FSRS grades: 1 again, 2 hard, 3 good, 4 easy. */
const RATINGS: Record<string, ReviewRating> = { "1": "again", "2": "hard", "3": "good", "4": "easy" };

/** Maps a key press on the review page to an action. Pure so it can be unit tested. */
export function reviewKeyAction(key: string, revealed: boolean, modifierHeld: boolean): ReviewKeyAction {
  if (modifierHeld) return null;
  if (!revealed) return key === " " || key === "Enter" ? { type: "reveal" } : null;
  const rating = RATINGS[key];
  return rating ? { type: "rate", rating } : null;
}

export type ReviewFront = "cloze" | "word";

/**
 * Picks which front the card opens on. A word with a usable paper sentence starts in cloze
 * mode, because recalling it in its real context is the whole point; anything else falls
 * back to the bare word rather than showing an empty blank.
 */
export function initialReviewFront(sentence: string | null | undefined, hasCloze: boolean): ReviewFront {
  return hasCloze && Boolean(sentence?.trim()) ? "cloze" : "word";
}
