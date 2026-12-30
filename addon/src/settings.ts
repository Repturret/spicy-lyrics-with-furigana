export type Provider = "google" | "openai" | "anthropic" | "gemini";
export type LlmProvider = Exclude<Provider, "google">;

export type TranslationSettings = {
  enabled: boolean;
  target: string;
  provider: Provider;
  /** Kept per provider, so switching back and forth keeps each one's. */
  models: Partial<Record<LlmProvider, string>>;
  keys: Partial<Record<LlmProvider, string>>;
  revision: boolean;
  aiReadings: boolean;
  prompt: string;
};

export const DEFAULT_MODEL: Record<LlmProvider, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-haiku-5-5",
  gemini: "gemini-3.5-flash-lite",
};

const KEY = "SpicyFurigana:translation";

const DEFAULTS: TranslationSettings = {
  enabled: true,
  target: "ko",
  provider: "google",
  models: {},
  keys: {},
  revision: true,
  aiReadings: true,
  prompt: "",
};

let defaultTarget = DEFAULTS.target;

/** The language to translate into until one has been saved. */
export function setDefaultTarget(target: string): void {
  defaultTarget = target;
}

export function loadSettings(): TranslationSettings {
  const defaults = { ...DEFAULTS, target: defaultTarget };
  try {
    return { ...defaults, ...JSON.parse(Spicetify.LocalStorage.get(KEY) ?? "{}") };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: TranslationSettings): void {
  Spicetify.LocalStorage.set(KEY, JSON.stringify(settings));
}

export type LlmConfig = { provider: LlmProvider; model: string; apiKey: string };

/** The model to ask, or null when translation is Google's alone. */
export function llmConfig(settings: TranslationSettings): LlmConfig | null {
  const { provider } = settings;
  if (provider === "google") return null;
  const apiKey = (settings.keys[provider] ?? "").trim();
  if (!apiKey) return null;
  return { provider, apiKey, model: settings.models[provider]?.trim() || DEFAULT_MODEL[provider] };
}
