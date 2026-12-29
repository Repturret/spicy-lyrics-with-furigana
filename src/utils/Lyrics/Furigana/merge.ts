import { isKanjiish, KANA_RE, LATIN_RE } from "./kana.ts";
import type { KanjiRun } from "./types.ts";

/**
 * Merges a romaji-derived run list with kuromoji's, kanji group by kanji group.
 * Romaji keeps compounds together and follows the line's context; kuromoji has a
 * dictionary. The dictionary wins on disagreement for a single kanji (愛 = あい,
 * not Google's いと) and for any run sitting in a punctuation-only kanji chain
 * (romaji's kanji-count split there is unreliable, see isChainAdjacent) -
 * otherwise a multi-kanji run keeps romaji's (kuromoji may have split it oddly).
 * A group only one side found is taken as-is.
 */
// True when, walking from `pos` in direction `dir`, a kanji is reached before
// any real kana - i.e. this run sits right next to another kanji group with
// nothing but punctuation/latin/digits between them (a "chain" in
// alignKanjiRuns's sense: "検証 is 不明瞭", "客観？主観？", "３次元(立体)").
// alignKanjiRuns splits such a chain's reading across its members by kanji
// COUNT, which is wrong whenever the members don't have equal mora-per-kanji
// (次元=3 kana/2 kanji vs 立体=4 kana/2 kanji), silently stealing characters
// from one neighbor to the other regardless of which one ends up too long or
// too short. kuromoji tokenises each word independently and isn't subject to
// this at all, so it's trustworthy here whichever direction the drift went.
function isChainAdjacent(surface: string, pos: number, dir: 1 | -1): boolean {
  for (let i = pos; i >= 0 && i < surface.length; i += dir) {
    const ch = surface[i];
    if (isKanjiish(ch)) return true;
    if (KANA_RE.test(ch)) return false;
  }
  return false;
}

// Google romanizes both おう and おお as "ō", so the romaji pass always writes the
// long vowel with う (程遠い -> ほどとう). Folding う after an o-row kana to お
// lets two readings that differ only in that spelling be recognised as the same.
function foldLongO(reading: string): string {
  return reading.replace(/([おこそとのほもよろごぞどぼぽを])う/g, "$1お");
}

function dictionaryWords(run: KanjiRun, kuromojiRuns: KanjiRun[]): KanjiRun[] | null {
  const inside = kuromojiRuns.filter((k) => k.start >= run.start && k.end <= run.end);
  const tiles =
    inside.length > 1 &&
    inside[0].start === run.start &&
    inside[inside.length - 1].end === run.end &&
    inside.every((word, i) => i === 0 || word.start === inside[i - 1].end);
  const reading = inside.map((word) => word.reading).join("");
  return tiles && foldLongO(reading) === foldLongO(run.reading) ? inside : null;
}

export function mergeRuns(
  surface: string,
  romajiRuns: KanjiRun[],
  kuromojiRuns: KanjiRun[]
): KanjiRun[] {
  const out: KanjiRun[] = [];
  const usedK = new Set<KanjiRun>();

  for (const r of romajiRuns) {
    const exact = kuromojiRuns.find((k) => k.start === r.start && k.end === r.end);
    if (exact) {
      usedK.add(exact);
      const singleKanji = r.end - r.start === 1;
      const chainAdjacent =
        !singleKanji &&
        (isChainAdjacent(surface, r.start - 1, -1) || isChainAdjacent(surface, r.end, 1));
      // The dictionary knows whether a long o is おう or おお; romaji can't.
      const onlyLongODiffers =
        exact.reading !== r.reading && foldLongO(exact.reading) === foldLongO(r.reading);
      if (
        exact.reading !== r.reading &&
        (singleKanji || chainAdjacent || onlyLongODiffers) &&
        !LATIN_RE.test(exact.reading)
      ) {
        out.push({ ...r, reading: exact.reading });
      } else {
        out.push(r);
      }
      continue;
    }
    // Kanji words written together (一層輝) are one run to the romanization. When the dictionary's
    // words inside it add up to the same reading, keep its word boundaries.
    const words = dictionaryWords(r, kuromojiRuns);
    if (words) {
      words.forEach((word) => usedK.add(word));
      out.push(...words);
      continue;
    }
    out.push(r);
  }

  // Kanji groups the romaji pass missed entirely - fill them from kuromoji.
  for (const k of kuromojiRuns) {
    if (usedK.has(k)) continue;
    if (!out.some((o) => o.start < k.end && o.end > k.start)) out.push(k);
  }

  return out.sort((a, b) => a.start - b.start);
}
