import type { CaptureEvent } from "./types";

/** Decides whether an incoming event belongs to the capture already on screen. */
export function acceptCaptureEvent(current: CaptureEvent | null, next: CaptureEvent): boolean {
  if (!current) return true;
  // A higher capture_id means a new capture started; a lower one is a late result for an old capture.
  if (next.capture_id !== undefined && current.capture_id !== undefined) return next.capture_id >= current.capture_id;
  if (next.status === "saved") return true;
  if (next.word_id !== undefined && current.word_id !== undefined) return next.word_id === current.word_id;
  return true;
}
