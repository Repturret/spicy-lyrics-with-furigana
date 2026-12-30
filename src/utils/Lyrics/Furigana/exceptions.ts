import { isKanjiish } from "./kana.ts";
import type { KanjiRun } from "./types.ts";

/**
 * Readings the user has set: for every song, for one song, or for one place in it. They have the
 * last word over everything else, and the narrower one wins.
 */

/** A reading for `match.slice(start, end)`, applied wherever `match` occurs. */
export type ReadingException = {
  id: string;
  match: string;
  start: number;
  end: number;
  reading: string;
  enabled: boolean;
  /** The one song it applies to; absent means every song. */
  songId?: string;
  /** That song's name, to tell entries apart in a list. */
  songTitle?: string;
  /** The one place in that song it applies to; absent means all of the song. */
  spot?: Spot;
};

/**
 * One place in a song. `line` is the line's position in the song's list and `text` its lyric
 * without spaces, so a line that repeats is told apart; `at` counts the characters before the word,
 * spaces left out, so a word that comes twice in a line is too.
 */
export type Spot = { line: number; text: string; at: number };

export type Song = { id: string; title: string };

export type ExceptionStore = {
  version: 1;
  reading: ReadingException[];
  // Carried through so a file that holds them is not thinned by a round trip.
  glossary: unknown[];
  song: Record<string, unknown>;
};

export const emptyStore = (): ExceptionStore => ({
  version: 1,
  reading: [],
  glossary: [],
  song: {},
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const spaceless = (text: string): string => text.replace(/[\s\u200B-\u200D\uFEFF]+/g, "");

export const spotOf = (text: string, line: number, start: number): Spot => ({
  line,
  text: spaceless(text),
  at: spaceless(text.slice(0, start)).length,
});

export const sameSpot = (a: Spot, b: Spot): boolean =>
  a.line === b.line && a.text === b.text && a.at === b.at;

const readingId = (
  match: string,
  start: number,
  end: number,
  songId?: string,
  spot?: Spot
): string => {
  const place = spot ? `@${spot.line}.${spot.at}` : "";
  return `reading:${songId ?? "*"}${place}:${match}:${start}-${end}`;
};

const asSpot = (raw: unknown): Spot | undefined =>
  isRecord(raw) &&
  typeof raw.line === "number" &&
  typeof raw.text === "string" &&
  typeof raw.at === "number"
    ? { line: raw.line, text: raw.text, at: raw.at }
    : undefined;

function normalizeReading(raw: unknown): ReadingException | null {
  if (!isRecord(raw)) return null;
  const { match, start, end, reading, songId, songTitle, enabled } = raw;
  if (typeof match !== "string" || typeof reading !== "string" || !match || !reading) return null;
  if (typeof start !== "number" || typeof end !== "number") return null;
  if (start < 0 || end <= start || end > match.length) return null;
  const song = typeof songId === "string" && songId ? songId : undefined;
  const spot = song ? asSpot(raw.spot) : undefined;
  return {
    id: readingId(match, start, end, song, spot),
    match,
    start,
    end,
    reading,
    enabled: enabled !== false,
    songId: song,
    songTitle: song && typeof songTitle === "string" ? songTitle : undefined,
    spot,
  };
}

/** Whatever was stored or imported, as a well-formed store: unusable entries are dropped. */
export function normalizeStore(raw: unknown): ExceptionStore {
  if (!isRecord(raw)) return emptyStore();
  return {
    version: 1,
    reading: Array.isArray(raw.reading)
      ? raw.reading.map(normalizeReading).filter((entry) => entry !== null)
      : [],
    glossary: Array.isArray(raw.glossary) ? raw.glossary : [],
    song: isRecord(raw.song) ? raw.song : {},
  };
}

/**
 * A reading for `target` as it occurs inside `context` (the context is what makes the rule narrow:
 * 前 is まえ only after 被告人). An empty context means the target stands alone. Null when the
 * target is not part of the context or a field is blank. With a `song`, the entry is for it alone,
 * and with a `spot` as well, for that one place, which needs no context.
 */
export function buildReadingEntry(
  context: string,
  target: string,
  reading: string,
  song?: Song,
  spot?: Spot
): ReadingException | null {
  const match = (song && spot ? "" : context.trim()) || target.trim();
  const part = target.trim();
  const start = match.indexOf(part);
  if (!part || start < 0) return null;
  return normalizeReading({
    match,
    start,
    end: start + part.length,
    reading: reading.trim(),
    songId: song?.id,
    songTitle: song?.title,
    spot,
  });
}

/** Adds an entry, replacing the one for the same match and range. */
export const withEntry = (store: ExceptionStore, entry: ReadingException): ExceptionStore => ({
  ...store,
  reading: [...store.reading.filter((existing) => existing.id !== entry.id), entry],
});

export const withoutEntry = (store: ExceptionStore, id: string): ExceptionStore => ({
  ...store,
  reading: store.reading.filter((entry) => entry.id !== id),
});

export const withEntryEnabled = (
  store: ExceptionStore,
  id: string,
  enabled: boolean
): ExceptionStore => ({
  ...store,
  reading: store.reading.map((entry) => (entry.id === id ? { ...entry, enabled } : entry)),
});

/** Parses an exported file; null when it is not an exceptions file at all. */
export function parseExport(text: string): ExceptionStore | null {
  try {
    const raw: unknown = JSON.parse(text);
    return isRecord(raw) && raw.version === 1 ? normalizeStore(raw) : null;
  } catch {
    return null;
  }
}

/** Imported entries win over existing ones with the same id; everything else is kept. */
export function mergeStores(base: ExceptionStore, incoming: ExceptionStore): ExceptionStore {
  const ids = new Set(incoming.reading.map((entry) => entry.id));
  return {
    ...base,
    reading: [...base.reading.filter((entry) => !ids.has(entry.id)), ...incoming.reading],
  };
}

const coversMatch = (entry: ReadingException): boolean =>
  entry.start === 0 && entry.end === entry.match.length;

const replace = (
  runs: KanjiRun[],
  start: number,
  end: number,
  reading: string
): KanjiRun[] => [
  ...runs.filter((run) => run.end <= start || run.start >= end),
  { start, end, reading },
];

function applyEntries(
  text: string,
  runs: KanjiRun[],
  entries: ReadingException[]
): KanjiRun[] {
  if (entries.length === 0) return runs;

  // A reading for a word on its own replaces the reading of a run that is exactly that word.
  const words = new Map(entries.filter(coversMatch).map((entry) => [entry.match, entry.reading]));
  let result = runs.map((run) => {
    const reading = words.get(text.slice(run.start, run.end));
    return reading ? { ...run, reading } : run;
  });

  // It also applies where the word was split into several runs, or got none, as long as no other
  // kanji touches it.
  for (const [match, reading] of words) {
    for (let at = text.indexOf(match); at !== -1; at = text.indexOf(match, at + 1)) {
      const end = at + match.length;
      const before = text[at - 1];
      const after = text[end];
      if ((before && isKanjiish(before)) || (after && isKanjiish(after))) continue;
      result = replace(result, at, end, reading);
    }
  }

  // Rules with a context apply wherever the context is, kanji around it or not: the user wrote it
  // on purpose. A longer context wins over a shorter one.
  const claimed: [number, number][] = [];
  const contexts = entries
    .filter((entry) => !coversMatch(entry))
    .sort((a, b) => b.match.length - a.match.length);
  for (const entry of contexts) {
    for (
      let at = text.indexOf(entry.match);
      at !== -1;
      at = text.indexOf(entry.match, at + entry.match.length)
    ) {
      const start = at + entry.start;
      const end = at + entry.end;
      if (claimed.some(([s, e]) => start < e && end > s)) continue;
      result = replace(result, start, end, entry.reading);
      claimed.push([start, end]);
    }
  }
  return result.sort((a, b) => a.start - b.start);
}

// Where the `at`th character that is not a space sits in `text`.
function offsetOf(text: string, at: number): number {
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (!spaceless(text[i])) continue;
    if (seen === at) return i;
    seen++;
  }
  return -1;
}

/**
 * A line's readings with the user's laid over them: those for all songs, then those for this one,
 * then those for this place in it. `line` is the line's position in the song, when it has one.
 */
export function applyExceptions(
  text: string,
  runs: KanjiRun[],
  store: ExceptionStore,
  songId?: string,
  line?: number
): KanjiRun[] {
  const enabled = store.reading.filter((entry) => entry.enabled);
  let result = applyEntries(
    text,
    runs,
    enabled.filter((entry) => !entry.songId)
  );
  if (!songId) return result;
  const here = enabled.filter((entry) => entry.songId === songId);
  result = applyEntries(
    text,
    result,
    here.filter((entry) => !entry.spot)
  );
  for (const { spot, match, reading } of here) {
    if (!spot || spot.line !== line || spot.text !== spaceless(text)) continue;
    const start = offsetOf(text, spot.at);
    if (start < 0 || !text.startsWith(match, start)) continue;
    result = replace(result, start, start + match.length, reading);
  }
  return result.sort((a, b) => a.start - b.start);
}
