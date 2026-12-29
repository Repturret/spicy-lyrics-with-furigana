/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { alignKanjiRuns } from "./align.ts";
import { mergeRuns } from "./merge.ts";
import { applyOverrides } from "./overrides.ts";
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
