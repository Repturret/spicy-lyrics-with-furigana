import { isKanjiish } from "./kana.ts";
import type { KanjiRun } from "./types.ts";

// Readings that get mangled - by kuromoji's IPADIC on the fallback path, or by
// Google reading a kanji in the wrong sense on the romaji path (愛してる as the
// 愛しい stem "itoshi", その先 as せん not さき). Each entry is
// [match, kanjiStart, kanjiEnd, reading]: `match` is searched in the line and
// `reading` is placed over match[kanjiStart..kanjiEnd].
type ReadingOverride = readonly [string, number, number, string];

const READING_OVERRIDES: ReadonlyArray<ReadingOverride> = [
  ["一昨日", 0, 3, "おととい"],
  ["一昨年", 0, 3, "おととし"],
  ["嗚呼", 0, 2, "ああ"],
  ["愛してる", 0, 1, "あい"],
  ["愛しな", 0, 1, "あい"],
  ["愛して", 0, 1, "あい"],
  ["愛した", 0, 1, "あい"],
  ["愛す", 0, 1, "あい"],
  ["愛され", 0, 1, "あい"],
  ["その先", 2, 3, "さき"],
  ["この先", 2, 3, "さき"],
  ["あの先", 2, 3, "さき"],
  ["先程", 0, 1, "さき"],
  ["先ほど", 0, 1, "さき"],
  ["糸解", 0, 1, "いと"],
  ["糸解", 1, 2, "ほど"],
  ["一時間", 0, 3, "いちじかん"],
  ["一分", 0, 2, "いっぷん"],
  ["一秒", 0, 2, "いちびょう"],
  // 間 after a verb / の is the "duration" 間 (あいだ), not ま.
  ["た間", 1, 2, "あいだ"],
  ["だ間", 1, 2, "あいだ"],
  ["の間", 1, 2, "あいだ"],
  // 間に合う is a fixed expression with ま, even right after た / の (longest match wins over the
  // あいだ rules above).
  ["間に合", 0, 1, "ま"],
  // Any other 間に is あいだ, so one song never reads the same 間に two ways. A compound (昼間に) has a
  // kanji touching it and is left to the analyzer.
  ["間に", 0, 1, "あいだ"],
  ["獣", 0, 1, "けもの"],
  // Standalone 側 / 他 take the kun reading, not the on reading of a compound.
  ["その他", 2, 3, "た"],
  ["他に", 0, 1, "ほか"],
  ["他の", 0, 1, "ほか"],
  ["他で", 0, 1, "ほか"],
  ["他は", 0, 1, "ほか"],
  ["側に", 0, 1, "そば"],
  ["側で", 0, 1, "そば"],
  ["側から", 0, 1, "そば"],
  ["側へ", 0, 1, "そば"],
  ["側にい", 0, 1, "そば"],
  // Compounds both passes read with the wrong on/kun mix.
  ["高鳴", 0, 1, "たか"],
  ["二重星", 2, 3, "せい"],
  ["魁星", 0, 2, "かいせい"],
  ["如何しよう", 0, 2, "どう"], // どうしようもない
  ["踠", 0, 1, "もが"], // rare kanji Google leaves as pinyin
  // Standalone 夜 + particle is よる, not the よ of 夜空 / 今夜.
  ["その夜", 2, 3, "よる"],
  ["この夜", 2, 3, "よる"],
  ["夜は", 0, 1, "よる"],
  ["夜が", 0, 1, "よる"],
  ["夜に", 0, 1, "よる"],
  ["夜も", 0, 1, "よる"],
  ["夜を", 0, 1, "よる"],
  ["夜の", 0, 1, "よる"],
  ["夜だ", 0, 1, "よる"],
  // 君 + particle is 君 (きみ), not the name suffix 〜君 (くん) Google sometimes hears. Kept
  // alongside the bare "君" catch-all below (longest match wins, so these are redundant with it
  // where they overlap) in case a future edit narrows that one.
  ["君と", 0, 1, "きみ"],
  ["君は", 0, 1, "きみ"],
  ["君が", 0, 1, "きみ"],
  ["君を", 0, 1, "きみ"],
  ["君の", 0, 1, "きみ"],
  ["君に", 0, 1, "きみ"],
  ["君も", 0, 1, "きみ"],
  ["君へ", 0, 1, "きみ"],
  ["君だ", 0, 1, "きみ"],
  ["君じゃ", 0, 1, "きみ"],
  ["君なら", 0, 1, "きみ"],
  ["君たち", 0, 1, "きみ"],
  // Bare 君 is always きみ. The name-suffix 〜君 (くん, as in 田中くん) is unaffected: it is always
  // preceded by another kanji (the name), and applyOverrides already skips a match whose kanji side
  // touches a neighbouring kanji, so くん continues to come from kuromoji/romaji there untouched.
  ["君", 0, 1, "きみ"],
  // 寂しい is さみしい far more often than さびしい in lyrics.
  ["寂しい", 0, 1, "さみ"],
  ["寂しく", 0, 1, "さみ"],
  ["寂しさ", 0, 1, "さみ"],
  // Standalone 後 + particle is のち, not the ご of a compound (後で / 後ろ excluded:
  // those are あとで / うしろ).
  ["後は", 0, 1, "のち"],
  ["後に", 0, 1, "のち"],
  ["後の", 0, 1, "のち"],
  ["後も", 0, 1, "のち"],
  ["後を", 0, 1, "のち"],
  ["後が", 0, 1, "のち"],
  ["後と", 0, 1, "のち"],
  ["後だ", 0, 1, "のち"],
  ["一人", 0, 2, "ひとり"],
  // A match is skipped when a kanji touches its kanji side (a bigger compound, 一人称), which also
  // skips 一人 right before a kanji-led word (一人笑える: ひとり + わら). Spell those out with the
  // following kanji in the key, re-supplying its own reading - a run the override replaces
  // can have swallowed it (romaji splitting 一人笑 as いち + にんわら).
  ["一人笑", 0, 2, "ひとり"],
  ["一人笑", 2, 3, "わら"],
  // 被告人 is ひこくじん; Google/kuromoji both split the line as 被告 + 人前 (ひこく + ひとまえ).
  ["被告人前", 0, 3, "ひこくじん"],
  ["被告人前", 3, 4, "まえ"],
  // 愛おしい is いとおしい (愛 = いと), not あい + おしい.
  ["愛おし", 0, 1, "いと"],
  // 嗤う (laugh scornfully) is わらう; Google romanizes it as ちい, kuromoji does not know it.
  ["嗤", 0, 1, "わら"],
  // 躁 (mania, 躁転) is not in kuromoji's dictionary.
  ["躁", 0, 1, "そう"],
  ["二人", 0, 2, "ふたり"],
  ["1人", 0, 2, "ひとり"],
  ["2人", 0, 2, "ふたり"],
  ["１人", 0, 2, "ひとり"],
  ["２人", 0, 2, "ふたり"],
  ["大人", 0, 2, "おとな"],
  // 泥濘む is ぬかるむ (kun), not the on-reading でいねい Google/kuromoji reach for.
  ["泥濘む", 0, 2, "ぬかる"],
  ["足元", 0, 2, "あしもと"],
  ["今日", 0, 2, "きょう"],
  ["明日", 0, 2, "あした"],
  ["昨日", 0, 2, "きのう"],
  // Google/romaji drift あい for the そう of 相対性 (そうたいせい).
  ["相対性", 0, 3, "そうたいせい"],
  // 空回る/空回り is からまわ (kun) in casual speech/lyrics, not そらまわ.
  ["空回", 0, 2, "からまわ"],
  ["何度", 0, 2, "なんど"],
  // Standalone 傍 + particle is そば, matching the 側 entries above.
  ["傍に", 0, 1, "そば"],
  ["傍で", 0, 1, "そば"],
  ["傍から", 0, 1, "そば"],
  ["傍へ", 0, 1, "そば"],
  // 熟れる (ripen) is うれる, not なれる/こなれる.
  ["熟れ", 0, 1, "う"],
  ["惰性", 0, 2, "だせい"],
  ["後味悪", 0, 3, "あとあじわる"],
  // 星街 (Hoshimachi, as in 星街すいせい) is ほしまち; Google hears it as ほしがい.
  ["星街", 0, 2, "ほしまち"],
  // 色 on its own is いろ in lyrics, not the on reading しょく Google/kuromoji pick for 朝焼け色.
  // A compound (景色, 色彩, 色々) has a kanji touching it and keeps its dictionary reading.
  ["色", 0, 1, "いろ"],
  // 背負う is せおう; the analyzers read it しょ.
  ["背負", 0, 2, "せお"],
  // 僕等 is ぼくら; the reading came back with a stray い from the next word (ぼくらい).
  ["僕等", 0, 2, "ぼくら"],
  // 上々 is じょうじょう; the dictionary reads 上 alone as うえ and leaves 々 out.
  ["上々", 0, 2, "じょうじょう"],
];

const DIGIT_PEOPLE: ReadonlyArray<readonly [string, string]> = [
  ["1人", "ひとり"],
  ["１人", "ひとり"],
  ["2人", "ふたり"],
  ["２人", "ふたり"],
];

export function applyOverrides(fullText: string, runs: KanjiRun[]): KanjiRun[] {
  let result = runs;
  const claimed: [number, number][] = [];
  // Longest match wins: 愛してる before 愛して, 一昨日 before 昨日.
  const ordered = [...READING_OVERRIDES].sort((a, b) => b[0].length - a[0].length);
  for (const [key, kStart, kEnd, yomi] of ordered) {
    let idx = fullText.indexOf(key);
    while (idx !== -1) {
      const matchEnd = idx + key.length;
      const runStart = idx + kStart;
      const runEnd = idx + kEnd;
      // Skip when a kanji touches the match on the side its kanji sits (一昨日 is
      // not 一 + 昨日) or the span is already covered by a longer override.
      // A kanji touching the match means it is part of a bigger compound
      // (茶の間 is not 茶 の 間=あいだ; その先生 is not その 先=さき 生). The
      // after-check only matters when the match ends on a kanji - a trailing
      // kana particle (他に, 側に) is already a hard word boundary.
      const before = fullText[idx - 1];
      const after = isKanjiish(key[key.length - 1]) ? fullText[matchEnd] : undefined;
      // claimed tracks the kanji ranges taken, so two entries on one match key
      // (糸解 -> 糸:いと + 解:ほど) don't block each other.
      const overlaps = claimed.some(([s, e]) => runStart < e && runEnd > s);
      if (!overlaps && !(before && isKanjiish(before)) && !(after && isKanjiish(after))) {
        result = result.filter((r) => r.end <= runStart || r.start >= runEnd);
        result.push({ start: runStart, end: runEnd, reading: yomi });
        claimed.push([runStart, runEnd]);
      }
      idx = fullText.indexOf(key, idx + key.length);
    }
  }
  // 1人 / 2人 are ひとり / ふたり even right before a kanji (1人眠れない): the generic rule above skips a
  // match a kanji touches, which let the analyzers read the digit and 人 apart (いち + にん).
  for (const [digits, yomi] of DIGIT_PEOPLE) {
    for (let idx = fullText.indexOf(digits); idx !== -1; idx = fullText.indexOf(digits, idx + 1)) {
      const before = fullText[idx - 1];
      if (before && /[0-9０-９]/.test(before)) continue;
      const runStart = idx;
      const runEnd = idx + digits.length;
      if (result.some((r) => r.start === runStart && r.end === runEnd && r.reading === yomi))
        continue;
      result = result.filter((r) => r.end <= runStart || r.start >= runEnd);
      result.push({ start: runStart, end: runEnd, reading: yomi });
    }
  }
  return result.sort((a, b) => a.start - b.start);
}
