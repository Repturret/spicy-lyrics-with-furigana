import {
  applyExceptions,
  type ExceptionStore,
  normalizeStore,
} from "../../../src/utils/Lyrics/Furigana/exceptions.ts";
import { type ReadingPair, withPairs } from "../../../src/utils/Lyrics/Furigana/pairs.ts";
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
 * The readings of one line, in order of trust: the dictionary, the romanization, the model, the
 * user's own.
 * `line` is the line's position in the song.
 */
export function runsFor(
  text: string,
  tokenizer: Tokenizer,
  romaji: string | undefined,
  store: ExceptionStore,
  songId: string | undefined,
  line: number,
  pairs?: ReadingPair[]
): KanjiRun[] {
  const local = lineReadings(
    text,
    tokenizer.tokenize(normalizeDigitsForTokenizer(text)),
    romaji
  );
  const found = pairs ? withPairs(text, local, pairs) : local;
  return applyExceptions(text, found, store, songId, line);
}
