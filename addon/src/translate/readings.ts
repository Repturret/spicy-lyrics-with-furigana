import type { ReadingPair } from "../../../src/utils/Lyrics/Furigana/pairs.ts";
import type { LlmConfig } from "../settings.ts";
import { hash, readCache, writeCache } from "./pipeline.ts";
import { callProvider, type Prompt } from "./providers.ts";

/** Asks the model for the sung reading of every kanji in a song's lines. */

export function buildReadingsPrompt(lines: string[]): Prompt {
  const system =
    'You add furigana to Japanese song lyrics. The input is a JSON object {"lines": [...]} of lyric lines. ' +
    "For EACH line return an array of [text, reading] pairs, one pair per run of consecutive kanji " +
    "(including 々 and 〇), in order of appearance. `text` is copied exactly from the line and contains ONLY " +
    "kanji - no kana, no okurigana, no punctuation. `reading` is the pronunciation as it is SUNG in this song, " +
    "in hiragana: follow the artist's intended reading even when it is unusual or artistic (ateji / gikun, " +
    "a kanji word deliberately read as a different word); use katakana only when the sung reading is a " +
    "loanword. Give the reading for the kanji only, never the okurigana after it. " +
    'Return ONLY a JSON object {"lines": [[["text","reading"], ...], ...]} with EXACTLY the same number of ' +
    "entries as the input, in the same order; use [] for a line with no kanji. No commentary.";
  return { system, user: JSON.stringify({ lines }) };
}

/** One pair list per line, or null when the answer cannot be matched to the lines. */
export function parseReadings(raw: string, expected: number): ReadingPair[][] | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  let data: any;
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  const lines = data?.lines;
  if (!Array.isArray(lines) || lines.length !== expected) return null;
  return lines.map((line: unknown) => {
    if (!Array.isArray(line)) return [];
    return line.flatMap((item: any) => {
      const text = Array.isArray(item) ? item[0] : item?.text;
      const reading = Array.isArray(item) ? item[1] : item?.reading;
      return typeof text === "string" && typeof reading === "string" && text && reading
        ? [{ text: text.trim(), reading: reading.trim() }]
        : [];
    });
  });
}

export const readingsKey = (config: LlmConfig, lines: string[]): string =>
  hash(JSON.stringify(["readings", config.provider, config.model, lines]));

export async function readingsForLines(
  config: LlmConfig,
  lines: string[]
): Promise<ReadingPair[][]> {
  const key = readingsKey(config, lines);
  const cached = readCache()[key];
  if (cached?.lines.length === lines.length) {
    return cached.lines.map((line) => JSON.parse(line ?? "[]"));
  }

  // A model sometimes merges or drops a line; one more try usually comes back whole.
  for (let attempt = 0; attempt < 2; attempt++) {
    const pairs = parseReadings(
      await callProvider(config, buildReadingsPrompt(lines)),
      lines.length
    );
    if (pairs) {
      writeCache(
        key,
        pairs.map((line) => JSON.stringify(line))
      );
      return pairs;
    }
  }
  throw new Error("the answer did not match the lines");
}
