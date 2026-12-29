import { isKanjiish, LATIN_RE } from "./kana.ts";
import type { KanjiRun } from "./types.ts";

const ROMAJI_TABLE: ReadonlyArray<readonly [string, string]> = [
  ["kya", "きゃ"],
  ["kyu", "きゅ"],
  ["kyo", "きょ"],
  ["gya", "ぎゃ"],
  ["gyu", "ぎゅ"],
  ["gyo", "ぎょ"],
  ["sha", "しゃ"],
  ["shu", "しゅ"],
  ["sho", "しょ"],
  ["shi", "し"],
  ["she", "しぇ"],
  ["cha", "ちゃ"],
  ["chu", "ちゅ"],
  ["cho", "ちょ"],
  ["chi", "ち"],
  ["che", "ちぇ"],
  ["ja", "じゃ"],
  ["ju", "じゅ"],
  ["jo", "じょ"],
  ["ji", "じ"],
  ["je", "じぇ"],
  ["nya", "にゃ"],
  ["nyu", "にゅ"],
  ["nyo", "にょ"],
  ["hya", "ひゃ"],
  ["hyu", "ひゅ"],
  ["hyo", "ひょ"],
  ["bya", "びゃ"],
  ["byu", "びゅ"],
  ["byo", "びょ"],
  ["pya", "ぴゃ"],
  ["pyu", "ぴゅ"],
  ["pyo", "ぴょ"],
  ["mya", "みゃ"],
  ["myu", "みゅ"],
  ["myo", "みょ"],
  ["rya", "りゃ"],
  ["ryu", "りゅ"],
  ["ryo", "りょ"],
  ["tsu", "つ"],
  ["dzu", "づ"],
  ["fa", "ふぁ"],
  ["fi", "ふぃ"],
  ["fe", "ふぇ"],
  ["fo", "ふぉ"],
  ["fu", "ふ"],
  ["va", "ゔぁ"],
  ["vi", "ゔぃ"],
  ["ve", "ゔぇ"],
  ["vo", "ゔぉ"],
  ["vu", "ゔ"],
  ["ka", "か"],
  ["ki", "き"],
  ["ku", "く"],
  ["ke", "け"],
  ["ko", "こ"],
  ["ga", "が"],
  ["gi", "ぎ"],
  ["gu", "ぐ"],
  ["ge", "げ"],
  ["go", "ご"],
  ["sa", "さ"],
  ["si", "し"],
  ["su", "す"],
  ["se", "せ"],
  ["so", "そ"],
  ["za", "ざ"],
  ["zi", "じ"],
  ["zu", "ず"],
  ["ze", "ぜ"],
  ["zo", "ぞ"],
  ["ta", "た"],
  ["ti", "ち"],
  ["tu", "つ"],
  ["te", "て"],
  ["to", "と"],
  ["da", "だ"],
  ["di", "ぢ"],
  ["du", "づ"],
  ["de", "で"],
  ["do", "ど"],
  ["na", "な"],
  ["ni", "に"],
  ["nu", "ぬ"],
  ["ne", "ね"],
  ["no", "の"],
  ["ha", "は"],
  ["hi", "ひ"],
  ["hu", "ふ"],
  ["he", "へ"],
  ["ho", "ほ"],
  ["ba", "ば"],
  ["bi", "び"],
  ["bu", "ぶ"],
  ["be", "べ"],
  ["bo", "ぼ"],
  ["pa", "ぱ"],
  ["pi", "ぴ"],
  ["pu", "ぷ"],
  ["pe", "ぺ"],
  ["po", "ぽ"],
  ["ma", "ま"],
  ["mi", "み"],
  ["mu", "む"],
  ["me", "め"],
  ["mo", "も"],
  ["ya", "や"],
  ["yu", "ゆ"],
  ["yo", "よ"],
  ["ra", "ら"],
  ["ri", "り"],
  ["ru", "る"],
  ["re", "れ"],
  ["ro", "ろ"],
  ["wa", "わ"],
  ["wo", "を"],
  ["wi", "ゐ"],
  ["we", "ゑ"],
  ["a", "あ"],
  ["i", "い"],
  ["u", "う"],
  ["e", "え"],
  ["o", "お"],
  ["n", "ん"],
];

/**
 * Cleans up quirks in Google's romaji transliteration before conversion:
 * corner-bracket quotes, its "~tsu" notation for a stand-alone sokuon, detached
 * combining macrons ("a ̄" -> "ā"), and suffix hyphens ("samu-sa" -> "samusa").
 */
function normalizeGoogleRomaji(input: string): string {
  return input
    .replace(/\s*̄/g, "̄")
    .normalize("NFC")
    .replace(/[`'‘’"“”«»「」『』〈〉《》【】]/g, " ")
    .replace(/[~〜～]\s*tsu/gi, "っ")
    .replace(/[~〜～]/g, " ")
    .replace(/(\p{L})-(\p{L})/gu, "$1$2");
}

/** Reverse-Hepburn: converts a romaji reading to hiragana, best effort. */
export function romajiToHiragana(input: string): string {
  let s = normalizeGoogleRomaji(input).toLowerCase();
  // long vowels -> the doubling most common for kanji readings
  s = s
    .replace(/ā/g, "aa")
    .replace(/ī/g, "ii")
    .replace(/ū/g, "uu")
    .replace(/ē/g, "ei")
    .replace(/ō/g, "ou")
    .replace(/â/g, "aa")
    .replace(/î/g, "ii")
    .replace(/û/g, "uu")
    .replace(/ê/g, "ei")
    .replace(/ô/g, "ou")
    .replace(/[‘’ʼ`]/g, "'");

  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];

    if (ch === " " || ch === "\t" || ch === "\n") {
      out += " ";
      i++;
      continue;
    }

    // sokuon: doubled consonant (kk, tt, ss, pp, tch...)
    if (ch !== "n" && !"aeiou".includes(ch)) {
      if (s.startsWith("tch", i) || ch === s[i + 1]) {
        out += "っ";
        i++;
        continue;
      }
    }

    // moraic n: not before a vowel or y
    if (ch === "n") {
      const after = s[i + 1];
      if (after === "'") {
        out += "ん";
        i += 2;
        continue;
      }
      if (after === undefined || !"aeiouy".includes(after)) {
        out += "ん";
        i++;
        continue;
      }
    }

    let matched = false;
    for (const [rom, kana] of ROMAJI_TABLE) {
      if (s.startsWith(rom, i)) {
        out += kana;
        i += rom.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += ch;
      i++;
    }
  }
  return out;
}

// Google spells particles phonetically (は as "wa", へ as "e", を as "o"), so an
// anchor taken from the surface may not match the reading verbatim.
const PARTICLE_ALT: ReadonlyArray<readonly [string, string]> = [
  ["は", "わ"],
  ["へ", "え"],
  ["を", "お"],
];

// Single-kana grammatical particles - when one of these follows a kanji it is
// NOT that kanji's okurigana.
const PARTICLE_KANA = new Set([
  "の",
  "は",
  "を",
  "に",
  "へ",
  "と",
  "も",
  "が",
  "や",
  "か",
  "ね",
  "よ",
  "わ",
  "さ",
  "ぞ",
  "な",
]);

function withParticleAlt(kana: string): string {
  let alt = kana;
  for (const [k, v] of PARTICLE_ALT) alt = alt.split(k).join(v);
  return alt;
}

const VOWEL_ROWS: ReadonlyArray<readonly [string, string]> = [
  ["あ", "ぁあかがさざただなはばぱまゃやらゎわ"],
  ["い", "ぃいきぎしじちぢにひびぴみり"],
  ["う", "ぅうくぐすずっつづぬふぶぷむゅゆるゔ"],
  ["え", "ぇえけげせぜてでねへべぺめれ"],
  ["お", "ぉおこごそぞとどのほぼぽもょよろを"],
];

function vowelOf(ch: string): string | null {
  for (const [vowel, row] of VOWEL_ROWS) if (row.includes(ch)) return vowel;
  return null;
}

/** `kana` with each ー replaced by the vowel the kana before it lengthens, once with お/え as written
 *  and once with the う/い they are usually spelled with when lengthened (おう, えい). */
function choonpuCandidates(kana: string): string[] {
  const build = (swap: boolean): string => {
    let out = "";
    for (const ch of kana) {
      if (ch !== "ー") {
        out += ch;
        continue;
      }
      let vowel = vowelOf(out[out.length - 1] ?? "") ?? "";
      if (swap) vowel = vowel === "お" ? "う" : vowel === "え" ? "い" : vowel;
      out += vowel;
    }
    return out;
  };
  return [...new Set([build(false), build(true)])];
}

function findAnchor(reading: string, kana: string, from: number): number {
  for (const candidate of new Set([kana, withParticleAlt(kana)])) {
    const at = reading.indexOf(candidate, from);
    if (at !== -1) return at;
  }
  // A chōonpu (ロー vs ロウ) or a dropped one. First give the long mark the vowel its own kana
  // lengthens (あー is ああ, おー is おお / おう) - trying a fixed list of vowels in order let あー
  // match the あう inside あ|あう|っとう (ああうっとう) and skip the う that belongs to 鬱陶.
  if (kana.includes("ー")) {
    for (const candidate of choonpuCandidates(kana)) {
      for (const alt of new Set([candidate, withParticleAlt(candidate)])) {
        const at = reading.indexOf(alt, from);
        if (at !== -1) return at;
      }
    }
    for (const rep of ["う", "お", "あ", "い", "え", ""]) {
      const swapped = kana.split("ー").join(rep);
      for (const candidate of new Set([swapped, withParticleAlt(swapped)])) {
        const at = reading.indexOf(candidate, from);
        if (at !== -1) return at;
      }
    }
  }
  return -1;
}

/**
 * Splits `surface` into maximal kanji / kana runs and, using the kana runs as
 * anchors into `reading`, returns the kana reading of each kanji run with its
 * character range. Works for a whole line or a single token.
 */
export function alignKanjiRuns(surface: string, rawReading: string): KanjiRun[] {
  // Punctuation / spaces / latin that Google passes through the romaji would
  // otherwise land inside a run or break an anchor - keep only kana here.
  const reading = rawReading.replace(/[^぀-ゟァ-ヺーヽヾー]/g, "");
  const runs: KanjiRun[] = [];
  let readIdx = 0;
  let i = 0;

  while (i < surface.length) {
    // Anything that is not a kanji - kana, punctuation, digits, latin - is an
    // anchor only: it never gets furigana, it just keeps us in sync with the
    // reading. Kana are expected in the reading; punctuation usually is not, so a
    // miss there is fine (leave the cursor put).
    if (!isKanjiish(surface[i])) {
      let j = i;
      while (j < surface.length && !isKanjiish(surface[j])) j++;
      const seg = surface.slice(i, j);
      const kanaSeg = seg.replace(/[^぀-ゟァ-ヺーヽヾー]/g, "");
      if (kanaSeg) {
        const at = findAnchor(reading, kanaSeg, readIdx);
        if (at !== -1) {
          readIdx = at + kanaSeg.length;
        } else if (kanaSeg.length >= 2) {
          // Google may have transliterated Latin ("lie" -> いえ) sitting between
          // the seg's kana, so match its first and last kana as separate anchors.
          const first = findAnchor(reading, kanaSeg[0], readIdx);
          const last = first !== -1 ? reading.indexOf(kanaSeg[kanaSeg.length - 1], first + 1) : -1;
          readIdx = last !== -1 ? last + 1 : first !== -1 ? first + 1 : readIdx + kanaSeg.length;
        } else {
          readIdx += kanaSeg.length;
        }
      }
      i = j;
      continue;
    }

    // Collect a chain of kanji runs joined only by spaces / punctuation (no kana
    // to anchor on between them), e.g. "三歩 僕". The reading stretch up to the
    // next real kana anchor covers the whole chain, so split it between the runs
    // by kanji count instead of letting the first run swallow it.
    const chain: { start: number; end: number }[] = [];
    let k = i;
    while (k < surface.length) {
      if (isKanjiish(surface[k])) {
        let e = k;
        while (e < surface.length && isKanjiish(surface[e])) e++;
        chain.push({ start: k, end: e });
        k = e;
      } else {
        let e = k;
        while (e < surface.length && !isKanjiish(surface[e])) e++;
        const gap = surface.slice(k, e);
        // Stop the chain at a real kana anchor, or at a digit - number+counter
        // readings (1分, 一秒) rendaku unpredictably and Google mangles them, so
        // splitting a chain across one only produces garbage.
        if (gap.replace(/[^぀-ゟァ-ヺーヽヾー]/g, "") || /[0-9０-９]/.test(gap)) break;
        k = e; // only punctuation / spaces - keep chaining
      }
    }

    const totalKanji = chain.reduce((sum, c) => sum + (c.end - c.start), 0);

    let anchorAt = reading.length;
    let anchorIsOkurigana = false;
    if (k < surface.length) {
      let e = k;
      while (e < surface.length && !isKanjiish(surface[e])) e++;
      const kanaSeg = surface.slice(k, e).replace(/[^぀-ゟァ-ヺーヽヾー]/g, "");
      // Require at least one kana per kanji before accepting the anchor so a
      // short kana that also occurs inside the reading (月 = つき, then 行き's き)
      // doesn't cut it short.
      const found = kanaSeg ? findAnchor(reading, kanaSeg, readIdx + totalKanji) : -1;
      anchorAt = found !== -1 ? found : Math.min(readIdx + totalKanji * 2, reading.length);
      // A non-particle kana right after the chain is okurigana attached to the
      // last kanji, so that run's reading is short (変え -> 変 = か). A particle
      // (三歩 の...) tells us nothing about the run length.
      anchorIsOkurigana = found !== -1 && !PARTICLE_KANA.has(kanaSeg[0]);
    }

    const span = reading.slice(readIdx, anchorAt);
    const lastKc = chain.length ? chain[chain.length - 1].end - chain[chain.length - 1].start : 0;
    let consumed = 0;
    chain.forEach((c, ci) => {
      const kc = c.end - c.start;
      let take: number;
      if (ci === chain.length - 1) {
        take = span.length - consumed;
      } else if (anchorIsOkurigana && chain.length === 2 && ci === chain.length - 2) {
        // Leave the okurigana-bound final run just ~1 kana per kanji; the rest
        // belongs to the compound before it. Only for a two-run chain: with more, the earlier runs
        // are separate words (朝・昼・晩毎食後必ず) and handing the second-to-last everything but the
        // last run's share shifts every reading after the first.
        take = Math.max(1, span.length - consumed - lastKc);
      } else {
        take = Math.round((span.length * kc) / (totalKanji || 1));
      }
      const rr = span.slice(consumed, consumed + take).trim();
      consumed += take;
      // A digit right before the kanji means it is a counter (1分, 3秒) whose
      // reading we can't derive reliably - skip rather than guess wrong.
      const afterDigit = /[0-9０-９]/.test(surface[c.start - 1] ?? "");
      // A reading far longer than its kanji run means the anchors drifted - drop it.
      if (
        !afterDigit &&
        rr &&
        rr !== surface.slice(c.start, c.end) &&
        !LATIN_RE.test(rr) &&
        rr.length <= kc * 4 + 2
      ) {
        runs.push({ start: c.start, end: c.end, reading: rr });
      }
    });

    readIdx = anchorAt;
    i = k;
  }

  return runs;
}
