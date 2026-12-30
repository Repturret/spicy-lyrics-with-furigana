import { llmConfig, type TranslationSettings } from "../../../lyrics-furigana/src/settings.ts";
import { forgetCached, translationKey } from "../../../lyrics-furigana/src/translate/pipeline.ts";
import { readingsKey } from "../../../lyrics-furigana/src/translate/readings.ts";
import { KANJI_RE } from "../../../lyrics-furigana/src/engine/kana.ts";
import { toTranslate } from "./translating.ts";

/** Each line of a song that has readings to ask about, once. */
export const kanjiLines = (texts: string[]): string[] => [
  ...new Set(texts.filter((text) => KANJI_RE.test(text))),
];

/** Drops the translation and the model's readings stored for one song, under these settings. */
export function forgetSong(texts: string[], settings: TranslationSettings): void {
  const config = llmConfig(settings);
  forgetCached([
    translationKey(toTranslate(texts, settings.target).batch, settings),
    ...(config ? [readingsKey(config, kanjiLines(texts))] : []),
  ]);
}
