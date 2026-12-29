import { alignKanjiRuns } from "./align.ts";
import { isKanjiish, katakanaToHiragana } from "./kana.ts";
import { applyOverrides } from "./overrides.ts";
import type { KanjiRun } from "./types.ts";

/** Readings given as (kanji text, reading) pairs, one line at a time. */
export type ReadingPair = { text: string; reading: string };

const KANA_ONLY_RE = /^[\u3040-\u309f\u30a0-\u30ffー]+$/;

/**
 * Positions the pairs in `fullText`. Pairs are matched in order; anything that doesn't line up with
 * the text, or isn't a pure kana reading, is dropped rather than guessed.
 */
export function runsFromPairs(fullText: string, pairs: ReadingPair[]): KanjiRun[] {
  const runs: KanjiRun[] = [];
  let cursor = 0;
  for (const pair of pairs) {
    let surface = pair.text;
    let reading = pair.reading.replace(/\s+/g, "");
    // A pair that spans kana inside it (抜き去って) cannot be one reading over one run; align it
    // against its own reading instead of dropping every kanji in it.
    if (
      [...surface.replace(/^\P{sc=Han}+|\P{sc=Han}+$/gu, "")].some((ch) => !isKanjiish(ch)) &&
      KANA_ONLY_RE.test(reading)
    ) {
      const at = fullText.indexOf(surface, cursor);
      if (at !== -1) {
        for (const run of alignKanjiRuns(
          katakanaToHiragana(surface),
          katakanaToHiragana(reading)
        )) {
          runs.push({ start: at + run.start, end: at + run.end, reading: run.reading });
        }
        cursor = at + surface.length;
      }
      continue;
    }
    // Okurigana sometimes stays on the surface: peel it off, and the same kana off the end of the
    // reading, so only the kanji carry a reading.
    while (surface && !isKanjiish(surface[surface.length - 1])) {
      const tail = katakanaToHiragana(surface[surface.length - 1]);
      surface = surface.slice(0, -1);
      if (reading.length > 1 && katakanaToHiragana(reading).endsWith(tail)) {
        reading = reading.slice(0, -1);
      }
    }
    while (surface && !isKanjiish(surface[0])) surface = surface.slice(1);
    if (!surface || !KANA_ONLY_RE.test(reading) || [...surface].some((ch) => !isKanjiish(ch))) {
      continue;
    }

    const at = fullText.indexOf(surface, cursor);
    if (at === -1) continue;
    runs.push({ start: at, end: at + surface.length, reading });
    cursor = at + surface.length;
  }
  return runs;
}

/**
 * A line's readings with the pairs laid over them. A kanji the pairs don't cover keeps the reading
 * it had, and the fixed corrections still have the last word.
 */
export function withPairs(fullText: string, base: KanjiRun[], pairs: ReadingPair[]): KanjiRun[] {
  const given = runsFromPairs(fullText, pairs);
  if (given.length === 0) return base;
  const kept = base.filter((run) => !given.some((g) => run.start < g.end && run.end > g.start));
  return applyOverrides(
    fullText,
    [...given, ...kept].sort((a, b) => a.start - b.start)
  );
}
