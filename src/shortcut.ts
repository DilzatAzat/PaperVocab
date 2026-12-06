// Converts between keyboard events, the backend accelerator format (e.g. "CTRL+SHIFT+L")
// and the label shown to people. Kept free of runtime imports so tests can load it directly.

export type ShortcutOs = "macos" | "windows";

export type KeyLike = {
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
};

export type Modifier = "CTRL" | "ALT" | "SHIFT" | "SUPER";

export type RecordResult =
  | { kind: "shortcut"; value: string }
  | { kind: "pending"; modifiers: Modifier[] }
  | { kind: "cancel" }
  | { kind: "error"; reason: "modifier" | "unsupported" };

const MODIFIER_ORDER: Modifier[] = ["CTRL", "ALT", "SHIFT", "SUPER"];
const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "OS", "AltGraph"]);
const PUNCTUATION: Record<string, string> = {
  Minus: "MINUS", Equal: "EQUAL", Comma: "COMMA", Period: "PERIOD", Slash: "SLASH", Semicolon: "SEMICOLON",
  Quote: "QUOTE", BracketLeft: "BRACKETLEFT", BracketRight: "BRACKETRIGHT", Backslash: "BACKSLASH", Backquote: "BACKQUOTE",
};
const KEY_LABELS: Record<string, string> = {
  SPACE: "Space", ARROWUP: "↑", ARROWDOWN: "↓", ARROWLEFT: "←", ARROWRIGHT: "→",
  MINUS: "-", EQUAL: "=", COMMA: ",", PERIOD: ".", SLASH: "/", SEMICOLON: ";", QUOTE: "'",
  BRACKETLEFT: "[", BRACKETRIGHT: "]", BACKSLASH: "\\", BACKQUOTE: "`",
};

/** Maps a physical key code (layout independent, unaffected by Option on macOS) to a backend key name. */
export function codeToKey(code: string): string | null {
  let match = /^Key([A-Z])$/.exec(code);
  if (match) return match[1];
  match = /^Digit([0-9])$/.exec(code);
  if (match) return match[1];
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) return code;
  if (code === "Space") return "SPACE";
  if (/^Arrow(Up|Down|Left|Right)$/.test(code)) return code.toUpperCase();
  return PUNCTUATION[code] ?? null;
}

function activeModifiers(event: KeyLike): Modifier[] {
  const active: Record<Modifier, boolean> = { CTRL: event.ctrlKey, ALT: event.altKey, SHIFT: event.shiftKey, SUPER: event.metaKey };
  return MODIFIER_ORDER.filter((modifier) => active[modifier]);
}

export function recordShortcut(event: KeyLike): RecordResult {
  const modifiers = activeModifiers(event);
  if (MODIFIER_KEYS.has(event.key) || /^(Shift|Control|Alt|Meta|OS)(Left|Right)?$/.test(event.code)) {
    return { kind: "pending", modifiers };
  }
  if (event.key === "Escape" && modifiers.length === 0) return { kind: "cancel" };
  const key = codeToKey(event.code);
  if (!key) return { kind: "error", reason: "unsupported" };
  // Shift alone would swallow normal typing in every app; function keys may stand alone.
  const hasCommandModifier = modifiers.some((modifier) => modifier !== "SHIFT");
  if (!hasCommandModifier && !/^F\d+$/.test(key)) return { kind: "error", reason: "modifier" };
  return { kind: "shortcut", value: [...modifiers, key].join("+") };
}

type ParsedShortcut = { modifiers: Modifier[]; key: string | null; commandOrControl: boolean };

export function parseShortcut(value: string): ParsedShortcut {
  const modifiers = new Set<Modifier>();
  let key: string | null = null;
  let commandOrControl = false;
  for (const raw of value.split("+")) {
    const token = raw.trim().toUpperCase();
    if (!token) continue;
    if (token === "CTRL" || token === "CONTROL") modifiers.add("CTRL");
    else if (token === "ALT" || token === "OPTION") modifiers.add("ALT");
    else if (token === "SHIFT") modifiers.add("SHIFT");
    else if (["SUPER", "CMD", "COMMAND", "META", "WIN"].includes(token)) modifiers.add("SUPER");
    else if (["CMDORCTRL", "CMDORCONTROL", "COMMANDORCTRL", "COMMANDORCONTROL"].includes(token)) commandOrControl = true;
    else key = token.replace(/^KEY([A-Z])$/, "$1").replace(/^DIGIT([0-9])$/, "$1");
  }
  return { modifiers: MODIFIER_ORDER.filter((modifier) => modifiers.has(modifier)), key, commandOrControl };
}

const MAC_SYMBOLS: Record<Modifier, string> = { CTRL: "⌃", ALT: "⌥", SHIFT: "⇧", SUPER: "⌘" };
const WINDOWS_NAMES: Record<Modifier, string> = { CTRL: "Ctrl", ALT: "Alt", SHIFT: "Shift", SUPER: "Win" };

export function keyLabel(key: string): string {
  return KEY_LABELS[key] ?? key;
}

export function formatModifiers(modifiers: Modifier[], os: ShortcutOs): string[] {
  return modifiers.map((modifier) => (os === "macos" ? MAC_SYMBOLS[modifier] : WINDOWS_NAMES[modifier]));
}

export function formatShortcut(value: string, os: ShortcutOs): string {
  const parsed = parseShortcut(value);
  const modifiers = new Set(parsed.modifiers);
  if (parsed.commandOrControl) modifiers.add(os === "macos" ? "SUPER" : "CTRL");
  const ordered = MODIFIER_ORDER.filter((modifier) => modifiers.has(modifier));
  // macOS menus list modifiers as ⌃⌥⇧⌘, which matches MODIFIER_ORDER.
  const parts = formatModifiers(ordered, os);
  if (parsed.key) parts.push(keyLabel(parsed.key));
  return os === "macos" ? parts.join("") : parts.join(" + ");
}
