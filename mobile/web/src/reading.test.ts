import { beforeAll, expect, test } from "bun:test";
import kuromoji from "kuromoji";
import { buildReadingEntry, emptyStore, withEntry } from "../../../src/utils/Lyrics/Furigana/exceptions.ts";
import { runsFor } from "./reading.ts";
import type { Tokenizer } from "./tokenizer.ts";

let tokenizer: Tokenizer;
beforeAll(async () => {
  tokenizer = await new Promise((resolve, reject) =>
    kuromoji
      .builder({ dicPath: `${import.meta.dir}/../node_modules/kuromoji/dict` })
      .build((error: unknown, built: Tokenizer) => (error ? reject(error) : resolve(built)))
  );
});

const read = (text: string, store = emptyStore(), romaji?: string) =>
  runsFor(text, tokenizer, romaji, store, "song", 0).map((run) => [
    text.slice(run.start, run.end),
    run.reading,
  ]);

test("reads a line's kanji with the dictionary and the fixed corrections", () => {
  expect(read("君を待つ")).toEqual([
    ["君", "きみ"],
    ["待", "ま"],
  ]);
  expect(read("僕等")).toEqual([["僕等", "ぼくら"]]);
});

test("a saved reading has the last word", () => {
  const entry = buildReadingEntry("", "君", "あなた");
  expect(read("君を待つ", withEntry(emptyStore(), entry))[0]).toEqual(["君", "あなた"]);
});

test("a line without kanji has nothing to read", () => {
  expect(read("ラララ")).toEqual([]);
});
