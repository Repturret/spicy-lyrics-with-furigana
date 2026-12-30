import {
  applyExceptions,
  type ExceptionStore,
  normalizeStore,
} from "../../../src/utils/Lyrics/Furigana/exceptions.ts";
import {
  lineReadings,
  normalizeDigitsForTokenizer,
} from "../../../src/utils/Lyrics/Furigana/readings.ts";
import type { KanjiRun } from "../../../src/utils/Lyrics/Furigana/types.ts";
import type { Tokenizer } from "./tokenizer.ts";

const KEY = "SpicyFurigana:exceptions";

export function loadExceptions(storage: Storage): ExceptionStore {
  try {
    return normalizeStore(JSON.parse(storage.getItem(KEY) ?? "null"));
  } catch {
    return normalizeStore(null);
  }
}

/**
 * The readings of one line, in order of trust: the dictionary, the romanization, the user's own.
 * `line` is the line's position in the song.
 */
export function runsFor(
  text: string,
  tokenizer: Tokenizer,
  romaji: string | undefined,
  store: ExceptionStore,
  songId: string | undefined,
  line: number
): KanjiRun[] {
  const found = lineReadings(
    text,
    tokenizer.tokenize(normalizeDigitsForTokenizer(text)),
    romaji
  );
  return applyExceptions(text, found, store, songId, line);
}
