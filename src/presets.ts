// Provider presets across the three native protocols the backend speaks.
// Model IDs are suggestions people can edit; providers rename models over time.
// No runtime imports, so Node tests can load this file directly.

import type { ApiProtocol } from "./types";

export const apiProtocols: ApiProtocol[] = ["openai", "anthropic", "gemini"];

export type ProviderPreset = {
  id: "deepseek" | "openai" | "anthropic" | "gemini" | "qwen" | "kimi" | "zhipu";
  label: string;
  protocol: ApiProtocol;
  baseUrl: string;
  model: string;
};

export const providerPresets: ProviderPreset[] = [
  { id: "deepseek", label: "DeepSeek", protocol: "openai", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { id: "openai", label: "OpenAI", protocol: "openai", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  { id: "anthropic", label: "Claude", protocol: "anthropic", baseUrl: "https://api.anthropic.com/v1", model: "claude-haiku-4-5" },
  { id: "gemini", label: "Gemini", protocol: "gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-flash" },
  { id: "qwen", label: "通义千问 (Qwen)", protocol: "openai", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus" },
  { id: "kimi", label: "Kimi", protocol: "openai", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
  { id: "zhipu", label: "智谱 GLM", protocol: "openai", baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4-flash" },
];

/** Accepts a stored or unknown value and returns a protocol the UI can render. */
export function normalizeProtocol(value: unknown): ApiProtocol {
  return value === "anthropic" || value === "gemini" ? value : "openai";
}

/**
 * Reduces a pasted endpoint to its base, so a full request URL copied from provider docs
 * still matches: `/chat/completions` (OpenAI), `/messages` (Anthropic), and
 * `/models/<id>:generateContent` or a bare `:generateContent` suffix (Gemini).
 */
export function normalizeBaseUrl(value: string): string {
  return value.trim()
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
    .replace(/\/models\/[^/]+:(?:stream)?generatecontent$/i, "")
    .replace(/:(?:stream)?generatecontent$/i, "")
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/messages$/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

/** A preset matches only when both the endpoint and the protocol agree. */
export function matchPreset(baseUrl: string, protocol: ApiProtocol): ProviderPreset | null {
  const normalized = normalizeBaseUrl(baseUrl);
  if (!normalized) return null;
  return providerPresets.find((preset) => preset.protocol === protocol && normalizeBaseUrl(preset.baseUrl) === normalized) ?? null;
}

/** Scheme + host + port, matching how the backend's `same_provider` compares origins. */
function originOf(value: string): string {
  try { return new URL(value.trim()).origin.toLowerCase(); } catch { return ""; }
}

export type KeyHint =
  /** The saved key belongs to this same service: blank keeps it. */
  | { kind: "saved" }
  /** A key is saved, but for another host or protocol, so it would be sent to the wrong provider. */
  | { kind: "replace"; example: string }
  /** Nothing saved yet: show the key shape this provider issues. */
  | { kind: "example"; example: string };

export function keyExample(protocol: ApiProtocol): string {
  return protocol === "anthropic" ? "sk-ant-…" : protocol === "gemini" ? "AIza…" : "sk-…";
}

/**
 * Decides what the key field should say. "Leave blank to keep it" is only true when the form
 * still points at the service the key was saved for; otherwise blank would reuse a key from
 * a different provider.
 */
export function keyHint(
  saved: { has_api_key: boolean; api_base_url: string; api_protocol?: unknown } | null | undefined,
  baseUrl: string,
  protocol: ApiProtocol,
): KeyHint {
  const example = keyExample(protocol);
  if (!saved?.has_api_key) return { kind: "example", example };
  const sameService = normalizeProtocol(saved.api_protocol) === protocol && originOf(saved.api_base_url) !== "" && originOf(saved.api_base_url) === originOf(baseUrl);
  return sameService ? { kind: "saved" } : { kind: "replace", example };
}
