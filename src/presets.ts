// Provider presets for OpenAI Chat Completions–compatible services.
// Model IDs are suggestions people can edit; providers rename models over time.

export type ProviderPreset = {
  id: "openai" | "deepseek" | "openrouter" | "siliconflow" | "ollama";
  label: string;
  baseUrl: string;
  model: string;
  /** Local services accept any non-empty key. */
  localNoKey?: boolean;
};

export const providerPresets: ProviderPreset[] = [
  { id: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  { id: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { id: "openrouter", label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
  { id: "siliconflow", label: "SiliconFlow", baseUrl: "https://api.siliconflow.cn/v1", model: "Qwen/Qwen2.5-7B-Instruct" },
  { id: "ollama", label: "Ollama", baseUrl: "http://localhost:11434/v1", model: "qwen2.5:7b", localNoKey: true },
];

export function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, "").replace(/\/chat\/completions$/, "").toLowerCase();
}

export function matchPreset(baseUrl: string): ProviderPreset | null {
  const normalized = normalizeBaseUrl(baseUrl);
  return providerPresets.find((preset) => normalizeBaseUrl(preset.baseUrl) === normalized) ?? null;
}
