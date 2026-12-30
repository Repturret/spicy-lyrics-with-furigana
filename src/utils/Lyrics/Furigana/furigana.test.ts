/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { alignKanjiRuns } from "./align.ts";
import {
  applyExceptions,
  buildReadingEntry,
  emptyStore,
  parseExport,
  spotOf,
  withEntry,
} from "./exceptions.ts";
import { mergeRuns } from "./merge.ts";
import { applyOverrides } from "./overrides.ts";
import { runsFromPairs, withPairs } from "./pairs.ts";
import { lineReadings } from "./readings.ts";
import { splitRomanized } from "./romaji.ts";
import { joinPieces, splitReading } from "./ruby.ts";
import type { KanjiRun } from "./types.ts";

const show = (text: string, runs: KanjiRun[]) =>
  runs.map((run) => `${text.slice(run.start, run.end)}:${run.reading}`);

describe("alignment", () => {
  test("anchors kanji runs on the kana around them", () => {
    const text = "朝・昼";
    expect(show(text, alignKanjiRuns(text, "あさひる"))).toEqual(["朝:あさ", "昼:ひる"]);
  });
});

describe("fixed corrections", () => {
  const read = (text: string) => show(text, applyOverrides(text, []));

  test("reads words the dictionary gets wrong", () => {
    expect(read("1人眠れない")).toEqual(["1人:ひとり"]);
    expect(read("間に合う")).toEqual(["間:ま"]);
    expect(read("その間に")).toEqual(["間:あいだ"]);
    expect(read("僕等 一心に")).toEqual(["僕等:ぼくら"]);
    expect(read("I feel 上々")).toEqual(["上々:じょうじょう"]);
  });

  test("leaves a kanji inside a longer word alone", () => {
    expect(read("景色")).toEqual([]);
    expect(read("昼間に")).toEqual([]);
  });
});

describe("cross-check with a romanization", () => {
  test("keeps the dictionary's words when they add up to the same reading", () => {
    const text = "一層輝いて";
    const dictionary = [
      { start: 0, end: 2, reading: "いっそう" },
      { start: 2, end: 3, reading: "かがや" },
    ];
    const romanized = [{ start: 0, end: 3, reading: "いっそうかがや" }];
    expect(show(text, mergeRuns(text, romanized, dictionary))).toEqual([
      "一層:いっそう",
      "輝:かがや",
    ]);
  });

  // A romanization runs the kanji on both sides of a space together, and sharing that out by the
  // number of kanji can hand one word's first or last kana to its neighbour.
  test("cuts a chain of kanji words where the dictionary knows one of them", () => {
    const text = "起爆　障壁崩壊";
    const dictionary = [
      { start: 0, end: 2, reading: "きばく" },
      { start: 3, end: 5, reading: "しょうへき" },
      { start: 5, end: 7, reading: "ほうかい" },
    ];
    const romanized = alignKanjiRuns(text, "きばくしょうへきほうかい");
    expect(show(text, mergeRuns(text, romanized, dictionary))).toEqual([
      "起爆:きばく",
      "障壁:しょうへき",
      "崩壊:ほうかい",
    ]);
  });

  test("keeps the romanization's reading of the word the dictionary gets wrong", () => {
    const text = "起爆　解放万歳";
    const dictionary = [
      { start: 0, end: 2, reading: "きばく" },
      { start: 3, end: 5, reading: "かいほう" },
      { start: 5, end: 6, reading: "まん" },
      { start: 6, end: 7, reading: "さい" },
    ];
    const romanized = alignKanjiRuns(text, "きばくかいほうばんざい");
    expect(show(text, mergeRuns(text, romanized, dictionary))).toEqual([
      "起爆:きばく",
      "解放万歳:かいほうばんざい",
    ]);
  });

  test("cuts from the far end of a chain too", () => {
    const text = "解放万歳　起爆";
    const dictionary = [{ start: 5, end: 7, reading: "きばく" }];
    const romanized = alignKanjiRuns(text, "かいほうばんざいきばく");
    expect(show(text, mergeRuns(text, romanized, dictionary))).toEqual([
      "解放万歳:かいほうばんざい",
      "起爆:きばく",
    ]);
  });

  test("takes the dictionary's readings when neither end of a chain agrees", () => {
    const text = "起爆　崩壊";
    const dictionary = [
      { start: 0, end: 2, reading: "よみ" },
      { start: 3, end: 5, reading: "ほうかい" },
    ];
    const romanized = alignKanjiRuns(text, "きばくほうかい");
    expect(show(text, mergeRuns(text, romanized, dictionary))).toEqual([
      "起爆:よみ",
      "崩壊:ほうかい",
    ]);
  });

  // A kana word of the line can also occur inside a kanji word's reading: the の of だいのう.
  describe("a romanization cut at kana inside a word's reading", () => {
    const noun = (start: number, reading: string) => ({ start, end: start + 2, reading });
    const merged = (text: string, romaji: string, dictionary: KanjiRun[]) =>
      show(text, mergeRuns(text, alignKanjiRuns(text, romaji), dictionary));

    test("is cut where the dictionary's word ends", () => {
      const text = "大脳の意志では";
      expect(merged(text, "だいのうのいしでは", [noun(0, "だいのう"), noun(3, "いし")])).toEqual([
        "大脳:だいのう",
        "意志:いし",
      ]);
    });

    test("leaves the next word its own reading from the romanization", () => {
      const text = "大脳の意志では";
      expect(merged(text, "だいのうのおもいでは", [noun(0, "だいのう"), noun(3, "いし")])).toEqual([
        "大脳:だいのう",
        "意志:おもい",
      ]);
    });

    test("is completed when no kanji follows", () => {
      expect(merged("大脳の", "だいのうの", [noun(0, "だいのう")])).toEqual(["大脳:だいのう"]);
    });

    test("is not mistaken for a shorter reading that is sung", () => {
      expect(merged("今日しか", "きょしか", [noun(0, "きょう")])).toEqual(["今日:きょ"]);
    });
  });

  test("ignores Latin words the line already had", () => {
    const tokens = [{ surface_form: "I feel " }, { surface_form: "上々" }];
    expect(show("I feel 上々", lineReadings("I feel 上々", tokens, "I feel jōjō"))).toEqual([
      "上々:じょうじょう",
    ]);
  });

  test("splits a batched answer back into lines", () => {
    const data = [[[null, null, null, "bokura\n\n;\n\nkimi"]]];
    expect(splitRomanized(data, 2)).toEqual(["bokura", "kimi"]);
    expect(splitRomanized(data, 3)).toEqual([]);
  });
});

describe("rendering", () => {
  test("puts a space between separate words and none inside one", () => {
    const { text, starts } = joinPieces([
      { text: "今", joined: false },
      { text: "日", joined: true },
      { text: "は", joined: false },
    ]);
    expect(text).toBe("今日 は");
    expect(starts).toEqual([0, 1, 3]);
  });

  test("shares a reading over the elements its kanji span", () => {
    expect(splitReading("きょう", [1, 1])).toEqual(["きょ", "う"]);
    expect(splitReading("あした", [1, 1])).toEqual(["あし", "た"]);
    expect(splitReading("め", [1, 1])).toEqual(["め", ""]);
  });
});

describe("readings given as pairs", () => {
  test("splits a pair that has kana inside it over its kanji", () => {
    const text = "私が私を追い抜き去っていく絵";
    const runs = runsFromPairs(text, [
      { text: "私", reading: "わたし" },
      { text: "私", reading: "わたし" },
      { text: "追い抜き去って", reading: "おいぬきさって" },
      { text: "絵", reading: "え" },
    ]);
    expect(show(text, runs)).toEqual([
      "私:わたし",
      "私:わたし",
      "追:お",
      "抜:ぬ",
      "去:さ",
      "絵:え",
    ]);
  });

  test("lays them over the line, keeping what they don't cover and the fixed corrections", () => {
    const text = "1人で何なん 絵";
    const base = [
      { start: 0, end: 2, reading: "ひとり" },
      { start: 3, end: 4, reading: "なに" },
      { start: 7, end: 8, reading: "え" },
    ];
    const merged = withPairs(text, base, [
      { text: "人", reading: "じん" },
      { text: "何", reading: "なん" },
    ]);
    expect(show(text, merged)).toEqual(["1人:ひとり", "何:なん", "絵:え"]);
  });
});

describe("the user's exceptions", () => {
  const store = (...entries: [string, string, string][]) =>
    entries.reduce(
      (acc, [context, target, reading]) => withEntry(acc, buildReadingEntry(context, target, reading)),
      emptyStore()
    );

  test("replace a run's reading, and a word split across runs", () => {
    const saved = store(["", "上々", "じょうじょう"]);
    const split = [{ start: 7, end: 8, reading: "うえ" }];
    expect(show("I feel 上々", applyExceptions("I feel 上々", split, saved))).toEqual([
      "上々:じょうじょう",
    ]);
    expect(show("至上々", applyExceptions("至上々", [], saved))).toEqual([]);
  });

  test("give a reading to a lone kanji that had none", () => {
    expect(show("恋の躁", applyExceptions("恋の躁", [], store(["", "躁", "そう"])))).toEqual([
      "躁:そう",
    ]);
  });

  test("with a context change only the target, and only there", () => {
    const saved = store(["被告人前", "前", "まえ"]);
    const runs = [{ start: 3, end: 4, reading: "ぜん" }];
    expect(show("被告人前", applyExceptions("被告人前", runs, saved))).toEqual(["前:まえ"]);
  });

  test("made for one song apply only there, and win over those for all", () => {
    const song = { id: "spotify:track:a", title: "A" };
    const saved = [
      buildReadingEntry("", "君", "きみ"),
      buildReadingEntry("", "君", "あなた", song),
      // A rule with a context for every song does not undo the song's own reading.
      buildReadingEntry("君と", "君", "くん"),
    ].reduce(withEntry, emptyStore());
    const read = (id?: string) => show("君と", applyExceptions("君と", [], saved, id));
    expect(read(song.id)).toEqual(["君:あなた"]);
    expect(read("spotify:track:b")).toEqual(["君:くん"]);
    expect(read()).toEqual(["君:くん"]);
    expect(parseExport(JSON.stringify(saved)).reading[1]).toMatchObject({
      songId: song.id,
      songTitle: "A",
    });
  });

  test("made for one place apply only to that word, on that line, in that song", () => {
    const song = { id: "spotify:track:a", title: "A" };
    const line = "私が 私を";
    // The second 私 of the line at position 3.
    const spot = spotOf(line, 3, 3);
    const saved = [
      buildReadingEntry("", "私", "ぼく", song),
      buildReadingEntry("", "私", "あたし", song, spot),
    ].reduce(withEntry, emptyStore());
    const read = (text: string, at: number, id = song.id) =>
      show(text, applyExceptions(text, [], saved, id, at));
    expect(read(line, 3)).toEqual(["私:ぼく", "私:あたし"]);
    // Spacing may differ between renderings; the place is the same.
    expect(read("私が私を", 3)).toEqual(["私:ぼく", "私:あたし"]);
    // The same line further on in the song.
    expect(read(line, 7)).toEqual(["私:ぼく", "私:ぼく"]);
    expect(read(line, 3, "spotify:track:b")).toEqual([]);
    expect(parseExport(JSON.stringify(saved)).reading.map((entry) => entry.spot)).toEqual([
      undefined,
      spot,
    ]);
  });

  test("read an exported file, and reject one that is not", () => {
    const file = JSON.stringify({
      version: 1,
      reading: [{ id: "x", match: "君", start: 0, end: 1, reading: "くん", enabled: false }],
    });
    expect(parseExport(file).reading[0]).toMatchObject({ match: "君", enabled: false });
    expect(parseExport('{"a":1}')).toBeNull();
    expect(buildReadingEntry("被告人前", "後", "あと")).toBeNull();
  });
});
