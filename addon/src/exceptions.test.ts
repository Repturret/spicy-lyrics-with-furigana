import { describe, expect, test } from "bun:test";
import {
  buildReadingEntry,
  withEntry,
} from "../../src/utils/Lyrics/Furigana/exceptions.ts";
import {
  deleteException,
  getExceptions,
  lastDeleted,
  undoDelete,
  updateExceptions,
} from "./exceptions.ts";

const stored = new Map<string, string>();
(globalThis as any).Spicetify = {
  LocalStorage: {
    get: (key: string) => stored.get(key) ?? null,
    set: (key: string, value: string) => stored.set(key, value),
  },
};

const add = (word: string, reading: string) =>
  updateExceptions((store) => withEntry(store, buildReadingEntry("", word, reading)));
const words = () => getExceptions().reading.map((entry) => `${entry.match}:${entry.reading}`);

describe("taking back a deleted reading", () => {
  test("puts them back one at a time, each where it was", () => {
    add("恋", "こい");
    add("愛", "あい");
    add("歌", "うた");
    const [first, second] = getExceptions().reading;
    deleteException(second.id);
    deleteException(first.id);
    expect(words()).toEqual(["歌:うた"]);
    expect(lastDeleted()?.match).toBe("恋");

    expect(undoDelete()).toBe(true);
    expect(words()).toEqual(["恋:こい", "歌:うた"]);
    expect(undoDelete()).toBe(true);
    expect(words()).toEqual(["恋:こい", "愛:あい", "歌:うた"]);
    expect(lastDeleted()).toBeUndefined();
    expect(undoDelete()).toBe(false);
  });

  test("leaves alone a reading saved for the word since", () => {
    deleteException(getExceptions().reading[0].id);
    add("恋", "れん");
    expect(undoDelete()).toBe(false);
    expect(words()).toEqual(["愛:あい", "歌:うた", "恋:れん"]);
  });
});
