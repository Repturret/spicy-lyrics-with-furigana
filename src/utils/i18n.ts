import { KO } from "./i18nKo.ts";

const LANGUAGE_KEY = "SpicyLyrics-language";

/** "ko" unless the stored language is "en". */
function language(): "ko" | "en" {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === "en" ? "en" : "ko";
  } catch {
    return "ko";
  }
}

/**
 * Settings text, in the user's language. The English wording is the key, so a string with no
 * translation shows as written. `{name}` placeholders are filled from `vars`.
 */
export function t(text: string, vars?: Record<string, string | number>): string {
  const base = language() === "ko" ? (KO[text] ?? text) : text;
  if (!vars) return base;
  return base.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match
  );
}
