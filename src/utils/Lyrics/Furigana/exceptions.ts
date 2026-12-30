import { isKanjiish } from "./kana.ts";
import type { KanjiRun } from "./types.ts";

/**
 * Readings the user has set. They apply to every song and have the last word over everything else.
 */

/** A reading for `match.slice(start, end)`, applied wherever `match` occurs. */
export type ReadingException = {
  id: string;
  match: string;
  start: number;
  end: number;
  reading: string;
  enabled: boolean;
  /** Entries tied to one song are kept, and written back out, but not applied. */
  songId?: string;
};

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

const readingId = (match: string, start: number, end: number, songId?: string): string =>
  `reading:${songId ?? "*"}:${match}:${start}-${end}`;

function normalizeReading(raw: unknown): ReadingException | null {
  if (!isRecord(raw)) return null;
  const { match, start, end, reading, songId, enabled } = raw;
  if (typeof match !== "string" || typeof reading !== "string" || !match || !reading) return null;
  if (typeof start !== "number" || typeof end !== "number") return null;
  if (start < 0 || end <= start || end > match.length) return null;
  const song = typeof songId === "string" && songId ? songId : undefined;
  return {
    id: readingId(match, start, end, song),
    match,
    start,
    end,
    reading,
    enabled: enabled !== false,
    songId: song,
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
 * target is not part of the context or a field is blank.
 */
export function buildReadingEntry(
  context: string,
  target: string,
  reading: string
): ReadingException | null {
  const match = context.trim() || target.trim();
  const part = target.trim();
  const start = match.indexOf(part);
  if (!part || start < 0) return null;
  return normalizeReading({
    match,
    start,
    end: start + part.length,
    reading: reading.trim(),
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

/** A line's readings with the user's laid over them. */
export function applyExceptions(
  text: string,
  runs: KanjiRun[],
  store: ExceptionStore
): KanjiRun[] {
  const entries = store.reading.filter((entry) => entry.enabled && !entry.songId);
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
