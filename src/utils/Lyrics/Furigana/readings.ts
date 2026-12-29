import { alignKanjiRuns, romajiToHiragana } from "./align.ts";
import { isKanjiish, katakanaToHiragana, KANA_RE, KANJI_RE } from "./kana.ts";
import { mergeRuns } from "./merge.ts";
import { applyOverrides } from "./overrides.ts";
import type { KanjiRun, Token } from "./types.ts";

const DIGIT_KANJI = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** A lone digit reads as a counter only when the tokenizer sees it as a kanji numeral. */
export function normalizeDigitsForTokenizer(text: string): string {
  return text.replace(/(?<![0-9０-９])[0-9０-９](?![0-9０-９])/g, (d) => {
    const code = d.charCodeAt(0);
    return DIGIT_KANJI[code >= 0xff10 ? code - 0xff10 : code - 0x30];
  });
}

/** Per-kanji-group readings out of the dictionary's tokens for a line. */
export function tokenRuns(tokens: Token[]): KanjiRun[] {
  const runs: KanjiRun[] = [];
  let offset = 0;
  for (const token of tokens) {
    const surface = token.surface_form ?? "";
    const reading = token.reading && token.reading !== "*" ? katakanaToHiragana(token.reading) : "";
    if (reading && [...surface].some(isKanjiish)) {
      for (const run of alignKanjiRuns(katakanaToHiragana(surface), reading)) {
        runs.push({ start: offset + run.start, end: offset + run.end, reading: run.reading });
      }
    }
    offset += surface.length;
  }
  return runs;
}

// Latin words in the line come back as they are, and would be read as romaji and aligned to kanji.
function dropLatinWords(text: string, romaji: string): string {
  let rest = romaji;
  for (const word of text.match(/[A-Za-z][A-Za-z']*/g) ?? []) {
    rest = rest.replace(new RegExp(`(?<![A-Za-z])${word}(?![A-Za-z])`, "i"), " ");
  }
  return rest;
}

function romajiRuns(text: string, source: string): KanjiRun[] {
  const romaji = dropLatinWords(text, source);
  const kana = romajiToHiragana(romaji).replace(/\s+/g, "");
  // Mostly-latin output means the line was not transliterated, so there is nothing to align to.
  const latinHeavy = (kana.match(/[a-z]/gi)?.length ?? 0) > 2;
  if (!KANA_RE.test(kana) || latinHeavy) return [];
  return alignKanjiRuns(katakanaToHiragana(text), kana);
}

/**
 * The readings for one line: the dictionary's, cross-checked with a romanization of the whole
 * line when there is one (it follows sentence context), then the fixed corrections.
 */
export function lineReadings(text: string, tokens: Token[], romaji?: string): KanjiRun[] {
  if (!KANJI_RE.test(text)) return [];
  const dictionary = tokenRuns(tokens);
  const fromRomaji = romaji ? romajiRuns(text, romaji) : [];
  const merged = fromRomaji.length
    ? dictionary.length
      ? mergeRuns(text, fromRomaji, dictionary)
      : fromRomaji
    : dictionary;
  return applyOverrides(text, merged);
}
