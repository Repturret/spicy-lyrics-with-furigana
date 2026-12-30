import { expect, test } from "bun:test";
import { parseSynced } from "./lrc.ts";
import { estimateWords, filled, partFilled, splitShare, withWords } from "./words.ts";

// Made-up words, not from any song. The file's own times run a second late against the line times.
const file = (lines: [string, number, number, [string, number][]][]) =>
  `version: '1.0'\nlines:\n${lines
    .map(
      ([text, start, end, words]) =>
        `- text: ${JSON.stringify(text)}\n  start_ms: ${start}\n  end_ms: ${end}\n  words:\n${words
          .map(([word, at]) => `  - text: ${JSON.stringify(word)}\n    start_ms: ${at}\n`)
          .join("")}`
    )
    .join("")}`;

test("takes word times as distances from the start of their line", () => {
  const [line] = withWords(
    parseSynced("[00:10.00]きみとあるく"),
    file([["きみとあるく", 11000, 14000, [["きみと", 11200], ["あるく", 12500]]]])
  );
  expect(line.words).toEqual([
    { text: "きみと", at: 10200 },
    { text: "あるく", at: 11500 },
  ]);
  expect(line.end).toBe(13000);
});

test("cuts the line as it is written, spaces and all, and ends it before the next", () => {
  const [line, next] = withWords(
    parseSynced("[00:01.00]あお い そら\n[00:03.00]つぎ"),
    file([["あおい そら", 1000, 9000, [["あお", 1000], ["い ", 1500], ["そら", 2000]]]])
  );
  expect(line.words.map((word) => word.text)).toEqual(["あお ", "い ", "そら"]);
  expect(line.words.map((word) => word.text).join("")).toBe(line.text);
  expect(line.end).toBe(3000);
  expect(next.words).toBeUndefined();
});

test("a line in one piece is lit whole, not filled", () => {
  const [line] = withWords(
    parseSynced("[00:01.00]ひとつ"),
    file([["ひとつ", 1000, 2000, [["ひとつ", 1000]]]])
  );
  expect(line.words).toBeUndefined();
});

test("a repeated line takes its own times, or the last there are", () => {
  const lines = withWords(
    parseSynced("[00:01.00]らら\n[00:05.00]らら\n[00:09.00]らら"),
    file([
      ["らら", 1000, 2000, [["ら", 1000], ["ら", 1100]]],
      ["らら", 5000, 6000, [["ら", 5000], ["ら", 5700]]],
    ])
  );
  expect(lines.map((line) => line.words[1].at - line.start)).toEqual([100, 700, 700]);
});

test("lines it cannot read are left as they were", () => {
  const lines = parseSynced("[00:01.00]そら");
  expect(withWords(lines, file([["うみ", 0, 1, [["う", 0], ["み", 1]]]]))).toEqual(lines);
  expect(withWords(lines, "lines: [unclosed")).toEqual(lines);
  expect(withWords(lines, "just words")).toEqual(lines);
});

test("fills each word from its start to the next one's", () => {
  const words = [
    { text: "a", at: 1000 },
    { text: "b", at: 2000 },
  ];
  expect(filled(words, 4000, 500)).toEqual([0, 0]);
  expect(filled(words, 4000, 1500)).toEqual([50, 0]);
  expect(filled(words, 4000, 3000)).toEqual([100, 50]);
  expect(filled(words, 4000, 9000)).toEqual([100, 100]);
  // Two words given the same moment, and an end that is not after the start.
  expect(filled([{ text: "a", at: 1000 }, { text: "b", at: 1000 }], 1000, 1000)).toEqual([100, 100]);
});

test("says how much of a file is split into words", () => {
  const two = file([
    ["ab", 0, 1, [["a", 0], ["b", 1]]],
    ["cd", 2, 3, [["cd", 2]]],
  ]);
  expect(splitShare(two)).toBe(0.5);
  expect(splitShare("not: yaml: at all:")).toBe(0);
});

test("a reading is sung as far as the characters under it", () => {
  // the third and fourth of a word's five characters
  expect(partFilled(20, 2, 2, 5)).toBe(0);
  expect(partFilled(60, 2, 2, 5)).toBe(50);
  expect(partFilled(100, 2, 2, 5)).toBe(100);
});

const worded = {
  start: 100,
  text: "ab",
  words: [{ text: "a", at: 100 }, { text: "b", at: 500 }],
  end: 900,
};
const estimated = (lrc: string) => estimateWords([worded, ...parseSynced(lrc)]).slice(1);

test("a line without word times is filled from its start to the next line's", () => {
  const [first, gap, second] = estimated("[00:01.00]そらをみた\n[00:03.00]\n[00:04.00]うみ");
  expect(first.words).toEqual([{ text: "そらをみた", at: 1000 }]);
  expect(first.end).toBe(3000);
  expect(first.estimated).toBe(true);
  expect(gap.words).toBeUndefined();
  expect(second.estimated).toBe(true);
});

test("a long wait after a line does not slow its fill to a crawl", () => {
  const [first, last] = estimated("[00:01.00]そら\n[00:31.00]うみ と");
  expect(first.end).toBe(1000 + 2 * 600);
  // the last line has nothing after it, and spaces take no time
  expect(last.end).toBe(31000 + 3 * 600);
});

test("lines timed by the file, and untimed ones, are left alone", () => {
  const lines = [worded, { start: undefined, text: "そら" }];
  expect(estimateWords(lines)).toEqual(lines);
});

test("a song timed by the line throughout stays line by line", () => {
  const lines = parseSynced("[00:01.00]そら\n[00:03.00]うみ");
  expect(estimateWords(lines)).toEqual(lines);
});
