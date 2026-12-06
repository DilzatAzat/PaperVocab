import type { ReviewRating } from "./types";

export type ReviewKeyAction = { type: "reveal" } | { type: "rate"; rating: ReviewRating } | null;

const RATINGS: Record<string, ReviewRating> = { "1": "unknown", "2": "familiar", "3": "known" };

/** Maps a key press on the review page to an action. Pure so it can be unit tested. */
export function reviewKeyAction(key: string, revealed: boolean, modifierHeld: boolean): ReviewKeyAction {
  if (modifierHeld) return null;
  if (!revealed) return key === " " || key === "Enter" ? { type: "reveal" } : null;
  const rating = RATINGS[key];
  return rating ? { type: "rate", rating } : null;
}
