// Pure popup header layout. No runtime imports, so Node tests can load this file directly.

import type { PlatformOs } from "./types";

export type PopupHeaderPart = "close" | "brand" | "source";

/**
 * macOS puts window controls on the leading edge, so the close dot comes first and the
 * source pill trails. Windows keeps the close button on the trailing edge.
 */
export function popupHeaderOrder(os: PlatformOs): PopupHeaderPart[] {
  return os === "macos" ? ["close", "brand", "source"] : ["brand", "source", "close"];
}
