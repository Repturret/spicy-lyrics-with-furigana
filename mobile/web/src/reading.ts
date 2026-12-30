import {
  applyExceptions,
  type ExceptionStore,
} from "../../../lyrics-furigana/src/engine/exceptions.ts";
import { type ReadingPair, withPairs } from "../../../lyrics-furigana/src/engine/pairs.ts";
import {
  lineReadings,
  normalizeDigitsForTokenizer,
} from "../../../lyrics-furigana/src/engine/readings.ts";
import type { KanjiRun } from "../../../lyrics-furigana/src/engine/types.ts";
import type { Tokenizer } from "./tokenizer.ts";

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
