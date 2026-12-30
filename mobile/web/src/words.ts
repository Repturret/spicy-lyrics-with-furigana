import { load } from "js-yaml";
import type { Line, Word } from "./lrc.ts";

/** Word by word timing, from the lyrics file that comes with a search result. */

type FileLine = {
  text?: unknown;
  start_ms?: unknown;
  end_ms?: unknown;
  words?: { text?: unknown; start_ms?: unknown }[];
};

const squeeze = (text: string): string => text.replace(/[\s\u200B-\u200D\uFEFF]+/g, "");

/** The file's lines; none when it cannot be read. */
function fileLines(file: string): FileLine[] {
  try {
    const lines = (load(file) as { lines?: unknown })?.lines;
    return Array.isArray(lines) ? lines.filter((line) => typeof line?.text === "string") : [];
  } catch {
    return [];
  }
}

const wordsOf = (line: FileLine) =>
  (Array.isArray(line.words) ? line.words : []).filter(
    (word) => typeof word?.text === "string" && squeeze(word.text) && typeof word.start_ms === "number"
  ) as { text: string; start_ms: number }[];

/** `text` cut into pieces holding the given numbers of characters, spaces not counted. */
function cut(text: string, lengths: number[]): string[] {
  let at = 0;
  return lengths.map((length, i) => {
    const from = at;
    if (i === lengths.length - 1) return text.slice(from);
    for (let held = 0; held < length && at < text.length; at++) if (squeeze(text[at])) held++;
    while (at < text.length && !squeeze(text[at])) at++;
    return text.slice(from, at);
  });
}

/**
 * The timed lines, with their words where the file splits them. The lines keep their own times: a
 * file can run early or late as a whole, so only a word's distance from its line's start is taken.
 */
export function withWords(lines: Line[], file: string): Line[] {
  const byText = new Map<string, FileLine[]>();
  for (const line of fileLines(file)) {
    const key = squeeze(line.text as string);
    if (byText.has(key)) byText.get(key).push(line);
    else byText.set(key, [line]);
  }
  const taken = new Map<string, number>();

  return lines.map((line, i) => {
    const key = squeeze(line.text);
    const same = byText.get(key);
    if (!key || line.start === undefined || !same) return line;
    const nth = taken.get(key) ?? 0;
    taken.set(key, nth + 1);
    const source = same[Math.min(nth, same.length - 1)];
    const words = wordsOf(source);
    // In one piece there is nothing to fill in turn.
    if (words.length < 2 || typeof source.start_ms !== "number") return line;
    if (squeeze(words.map((word) => word.text).join("")) !== key) return line;

    const origin = source.start_ms;
    const pieces = cut(
      line.text,
      words.map((word) => squeeze(word.text).length)
    );
    const timed: Word[] = pieces.map((text, n) => ({
      text,
      at: line.start + words[n].start_ms - origin,
    }));
    const stated =
      typeof source.end_ms === "number" ? line.start + source.end_ms - origin : Infinity;
    const end = Math.min(stated, lines[i + 1]?.start ?? Infinity);
    return { ...line, words: timed, end: Number.isFinite(end) ? end : timed.at(-1).at + 1000 };
  });
}

// Sung more slowly than this, a character is being waited after rather than sung.
const SLOWEST_MS = 600;

/**
 * In a song with some lines timed word by word, gives the other timed lines a fill all the same: an
 * even sweep from the line's start to the next one's. It is a guess at the timing, and says so with
 * `estimated`. A song timed by the line throughout is left as it is.
 */
export function estimateWords(lines: Line[]): Line[] {
  if (!lines.some((line) => line.words)) return lines;
  return lines.map((line, i) => {
    const length = squeeze(line.text).length;
    if (line.words || line.start === undefined || length === 0) return line;
    const end = Math.min(lines[i + 1]?.start ?? Infinity, line.start + length * SLOWEST_MS);
    return { ...line, words: [{ text: line.text, at: line.start }], end, estimated: true };
  });
}

/** How far each word has been sung, in percent. */
export const filled = (words: Word[], end: number, positionMs: number): number[] =>
  words.map((word, i) => {
    const until = words[i + 1]?.at ?? end;
    if (positionMs >= until) return 100;
    if (positionMs <= word.at) return 0;
    return Math.round((100 * (positionMs - word.at)) / (until - word.at));
  });

/**
 * How far the characters from `from`, `length` of them, have been sung, in percent, when `fill`
 * percent of the `total` characters of their word have.
 */
export const partFilled = (fill: number, from: number, length: number, total: number): number =>
  Math.round(Math.min(100, Math.max(0, (100 * ((fill * total) / 100 - from)) / length)));

/** The share of a file's lines of lyrics that are split into words, from 0 to 1. */
export function splitShare(file: string): number {
  const lines = fileLines(file).filter((line) => squeeze(line.text as string));
  if (lines.length === 0) return 0;
  return lines.filter((line) => wordsOf(line).length > 1).length / lines.length;
}
