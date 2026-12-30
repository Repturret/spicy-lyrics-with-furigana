import { isKanjiish, katakanaToHiragana, KANA_RE, KANJI_RE, LATIN_RE } from "./kana.ts";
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

const sameReading = (a: string, b: string): boolean => foldLongO(a) === foldLongO(b);

// The dictionary's words that cover a run exactly, end to end; none when they do not.
function wordsCovering(run: KanjiRun, kuromojiRuns: KanjiRun[]): KanjiRun[] {
  const inside = kuromojiRuns.filter((k) => k.start >= run.start && k.end <= run.end);
  const covers =
    inside.length > 0 &&
    inside[0].start === run.start &&
    inside[inside.length - 1].end === run.end &&
    inside.every((word, i) => i === 0 || word.start === inside[i - 1].end);
  return covers ? inside : [];
}

const readingOf = (words: KanjiRun[]): string => words.map((word) => word.reading).join("");

function dictionaryWords(run: KanjiRun, kuromojiRuns: KanjiRun[]): KanjiRun[] | null {
  const words = wordsCovering(run, kuromojiRuns);
  return words.length > 1 && sameReading(readingOf(words), run.reading) ? words : null;
}

// Only punctuation or spaces between them: what alignKanjiRuns shares one reading out over.
function chained(surface: string, a: KanjiRun, b: KanjiRun): boolean {
  const gap = surface.slice(a.end, b.start);
  return !KANJI_RE.test(gap) && !KANA_RE.test(gap) && !/[0-9０-９]/.test(gap);
}

const kanjiCount = (run: KanjiRun): number => run.end - run.start;

/**
 * Where the dictionary's reading of the first or last word of a chain is found at that end of the
 * chain's reading, the word ends there, whatever a split by kanji count made of it.
 */
function cutChain(chain: KanjiRun[], kuromojiRuns: KanjiRun[]): KanjiRun[] {
  const out = [...chain];
  const full = readingOf(chain);
  let [first, last, from, to] = [0, chain.length - 1, 0, full.length];
  while (first < last) {
    const known = readingOf(wordsCovering(chain[first], kuromojiRuns));
    if (!known || from + known.length >= to) break;
    if (!sameReading(full.slice(from, from + known.length), known)) break;
    out[first] = { ...chain[first], reading: full.slice(from, from + known.length) };
    from += known.length;
    first++;
  }
  while (first < last) {
    const known = readingOf(wordsCovering(chain[last], kuromojiRuns));
    if (!known || to - known.length <= from) break;
    if (!sameReading(full.slice(to - known.length, to), known)) break;
    out[last] = { ...chain[last], reading: full.slice(to - known.length, to) };
    to -= known.length;
    last--;
  }
  if (first === 0 && last === chain.length - 1) return chain;

  // What is left between is the other words'.
  const rest = full.slice(from, to);
  let kanji = chain.slice(first, last + 1).reduce((sum, run) => sum + kanjiCount(run), 0);
  let at = 0;
  for (let i = first; i <= last; i++) {
    const take = Math.round(((rest.length - at) * kanjiCount(chain[i])) / kanji);
    out[i] = { ...chain[i], reading: rest.slice(at, at + take) };
    at += take;
    kanji -= kanjiCount(chain[i]);
  }
  return out;
}

function cutChains(surface: string, runs: KanjiRun[], kuromojiRuns: KanjiRun[]): KanjiRun[] {
  const chains: KanjiRun[][] = [];
  for (const run of runs) {
    const chain = chains[chains.length - 1];
    if (chain && chained(surface, chain[chain.length - 1], run)) chain.push(run);
    else chains.push([run]);
  }
  return chains.flatMap((chain) => (chain.length > 1 ? cutChain(chain, kuromojiRuns) : chain));
}

/**
 * The kana of the line are what a romanization's reading is cut at, and one can occur inside a
 * word's own reading: の in だいのう cuts 大脳の意志 into だい and うのいし. It shows as a reading that
 * stops short of the dictionary's right where the line's next kana would seem to start. The word is
 * then read to the end of the dictionary's reading, and the next one gets back what it was given.
 */
function cutAfterWords(surface: string, runs: KanjiRun[], kuromojiRuns: KanjiRun[]): KanjiRun[] {
  const out = [...runs];
  for (let i = 0; i < out.length; i++) {
    const run = out[i];
    const known = readingOf(wordsCovering(run, kuromojiRuns));
    if (known.length <= run.reading.length) continue;
    if (!sameReading(known.slice(0, run.reading.length), run.reading)) continue;

    const next = out[i + 1];
    const gap = surface.slice(run.end, next?.start);
    const kana = katakanaToHiragana([...gap].filter((ch) => KANA_RE.test(ch)).join(""));
    const missing = known.slice(run.reading.length);
    if (!kana || !(missing.startsWith(kana) || kana.startsWith(missing))) continue;

    // Without kanji before the next kana there is no one to take the rest back from.
    if (next && !KANJI_RE.test(gap)) {
      const full = run.reading + kana + next.reading;
      const after = known.length + kana.length;
      if (full.length <= after || !sameReading(full.slice(0, after), known + kana)) continue;
      out[i + 1] = { ...next, reading: full.slice(after) };
    }
    out[i] = { ...run, reading: known };
  }
  return out;
}

export function mergeRuns(
  surface: string,
  romajiRuns: KanjiRun[],
  kuromojiRuns: KanjiRun[]
): KanjiRun[] {
  const out: KanjiRun[] = [];
  const usedK = new Set<KanjiRun>();

  const cut = cutAfterWords(surface, cutChains(surface, romajiRuns, kuromojiRuns), kuromojiRuns);
  for (const r of cut) {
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
