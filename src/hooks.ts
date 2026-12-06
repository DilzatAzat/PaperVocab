import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { tauriAvailable } from "./api";

/**
 * Subscribes to a Tauri event once per mount. The latest handler is read through a ref,
 * so re-renders never resubscribe (which previously dropped events between unlisten and listen).
 * `listen` resolves asynchronously; if the component unmounts first, the late unlisten runs immediately.
 */
export function useTauriEvent<T>(name: string, handler: (payload: T) => void) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!tauriAvailable) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    // Scope the subscription to this window so an `emit_to("main", ...)` from Rust
    // never reaches the capture popup (a bare string target means `{ kind: "AnyLabel", label }`).
    listen<T>(name, (event) => handlerRef.current(event.payload), { target: getCurrentWindow().label })
      .then((fn) => { if (disposed) fn(); else unlisten = fn; })
      .catch(() => undefined);
    return () => { disposed = true; unlisten?.(); };
  }, [name]);
}

/** Keeps a ref pointed at the latest value, for callbacks registered once. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
