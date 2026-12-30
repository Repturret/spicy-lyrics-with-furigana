import type { LlmConfig, TranslationSettings } from "../settings.ts";
import { llmConfig } from "../settings.ts";
import { translateWithGoogle } from "./google.ts";
import { buildPrompt, buildRevisionPrompt, parseIndexedLines } from "./prompts.ts";
import { callProvider } from "./providers.ts";
import { driftedFromDraft, hasTranslationDefect } from "./quality.ts";

/**
 * A song is translated in up to three steps, each shown as it arrives: Google, so there is
 * something at once; then the chosen model with the whole song as context; then an optional second
 * pass that repairs the model's drafts.
 */

const CACHE_KEY = "SpicyFurigana:translations";
// Each song takes one entry for its translation and one for its readings.
const CACHE_SIZE = 120;
const RETRY_NOTE =
  "Your previous answer for these lines was rejected: it left source-language characters or a placeholder " +
  "token (such as DONT_USE) in the text. Translate every line completely into the target language, with " +
  "natural words of that language only, and never output placeholder tokens.";

export type Show = (index: number, translation: string) => void;
type Cache = Record<string, { at: number; lines: (string | null)[] }>;

const bare = (text: string): string => text.replace(/[\p{P}\p{Z}\s]/gu, "").toLowerCase();
const hasContent = (text: string): boolean => /[\p{L}\p{N}]/u.test(text);

export function hash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

export function readCache(): Cache {
  try {
    return JSON.parse(Spicetify.LocalStorage.get(CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function writeCache(key: string, lines: (string | null)[]): void {
  const cache = readCache();
  cache[key] = { at: Date.now(), lines };
  Object.keys(cache)
    .sort((a, b) => cache[b].at - cache[a].at)
    .slice(CACHE_SIZE)
    .forEach((old) => delete cache[old]);
  try {
    Spicetify.LocalStorage.set(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage is full: translating again next time is all that is lost.
  }
}

export function clearTranslationCache(): void {
  Spicetify.LocalStorage.set(CACHE_KEY, "{}");
}

export function forgetCached(keys: string[]): void {
  const cache = readCache();
  keys.forEach((key) => delete cache[key]);
  Spicetify.LocalStorage.set(CACHE_KEY, JSON.stringify(cache));
}

/** What a translation of these lines is stored under: everything that shapes the answer. */
export function translationKey(lines: string[], settings: TranslationSettings): string {
  const config = llmConfig(settings);
  return hash(
    JSON.stringify([
      config?.provider ?? "google",
      config?.model,
      settings.target,
      config && settings.revision,
      config && settings.prompt,
      lines,
    ])
  );
}

/** The model's answer per line; lines it skipped are asked for once more. */
async function ask(
  config: LlmConfig,
  lines: string[],
  settings: TranslationSettings,
  context: string[],
  note = ""
): Promise<(string | null)[]> {
  const custom = [settings.prompt, note].filter((part) => part?.trim()).join("\n");
  const request = async (part: string[]) =>
    parseIndexedLines(
      await callProvider(config, buildPrompt(part, settings.target, null, custom, context)),
      part.length
    ) ?? part.map(() => null);

  const answers = await request(lines);
  const missing = answers.flatMap((answer, i) =>
    answer === null && hasContent(lines[i]) ? [i] : []
  );
  if (missing.length > 0) {
    const again = await request(missing.map((i) => lines[i]));
    missing.forEach((index, k) => {
      answers[index] = again[k];
    });
  }
  return answers.map((answer) => answer?.trim() || null);
}

async function withModel(
  config: LlmConfig,
  lines: string[],
  settings: TranslationSettings,
  context: string[],
  show: Show
): Promise<boolean> {
  const bad = (i: number, text: string) => hasTranslationDefect(lines[i], text, settings.target);

  const drafts = await ask(config, lines, settings, context);
  const defective = drafts.flatMap((draft, i) => (draft && bad(i, draft) ? [i] : []));
  if (defective.length > 0) {
    const again = await ask(
      config,
      defective.map((i) => lines[i]),
      settings,
      context,
      RETRY_NOTE
    );
    defective.forEach((index, k) => {
      drafts[index] = again[k];
    });
  }
  drafts.forEach((draft, i) => {
    if (draft && !bad(i, draft)) show(i, draft);
  });
  const complete = drafts.every((draft, i) => (draft && !bad(i, draft)) || !hasContent(lines[i]));

  const revisable = drafts.flatMap((draft, i) => (draft && !bad(i, draft) ? [i] : []));
  if (!settings.revision || revisable.length === 0) return complete;
  const revised =
    parseIndexedLines(
      await callProvider(
        config,
        buildRevisionPrompt(
          revisable.map((i) => lines[i]),
          revisable.map((i) => drafts[i]),
          settings.target,
          settings.prompt,
          context
        )
      ),
      revisable.length
    ) ?? [];
  revisable.forEach((index, k) => {
    const text = revised[k]?.trim();
    // A rewrite that lost or gained a lot of text changed what the line says: keep the draft.
    if (text && !bad(index, text) && !driftedFromDraft(drafts[index], text)) show(index, text);
  });
  return complete;
}

/**
 * Translates lines of one song, calling `show` each time a line has a better translation.
 * `context` is the rest of the song, for the model to hear how it sounds.
 */
export async function translateSong(
  lines: string[],
  context: string[],
  settings: TranslationSettings,
  show: Show,
  onError: (error: unknown) => void
): Promise<void> {
  const config = llmConfig(settings);
  const shown: (string | null)[] = lines.map(() => null);
  const emit: Show = (index, translation) => {
    // A line that comes back as it went in was already in the target language.
    if (bare(translation) === bare(lines[index])) return;
    shown[index] = translation;
    show(index, translation);
  };

  const key = translationKey(lines, settings);
  const cached = readCache()[key];
  const defective = (translation: string | null, i: number) =>
    !!translation && hasTranslationDefect(lines[i], translation, settings.target);
  // A model's song stored with source text left in it is worth asking for again. Google's would
  // only come back the same.
  if (cached?.lines.length === lines.length && !(config && cached.lines.some(defective))) {
    cached.lines.forEach((translation, i) => translation && show(i, translation));
    return;
  }

  const google = await translateWithGoogle(lines, settings.target);
  // A word left untranslated among the other lines often goes through when its line is alone.
  for (let i = 0; i < lines.length; i++) {
    if (!defective(google[i], i)) continue;
    const [alone] = await translateWithGoogle([lines[i]], settings.target);
    if (alone && !defective(alone, i)) google[i] = alone;
  }
  google.forEach((translation, i) => translation && emit(i, translation));

  if (!config) {
    if (google.every((translation, i) => translation !== null || !hasContent(lines[i]))) {
      writeCache(key, shown);
    }
    return;
  }
  try {
    if (await withModel(config, lines, settings, context, emit)) writeCache(key, shown);
  } catch (error) {
    onError(error);
  }
}
