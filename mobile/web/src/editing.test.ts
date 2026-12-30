import { expect, test } from "bun:test";
import {
  buildReadingEntry,
  emptyStore,
  type ExceptionStore,
  spotOf,
  withEntry,
} from "../../../lyrics-furigana/src/engine/exceptions.ts";
import { nearest, savedFor, savedWord, songOf } from "./editing.ts";

const song = { id: "spotify:track:1", title: "歌 - 歌手" };
const spot = spotOf("君と君", 3, 2);
const entry = (reading: string, of?: typeof song, at?: typeof spot) =>
  buildReadingEntry("", "君", reading, of, at);
const store = (...entries: ReturnType<typeof entry>[]): ExceptionStore =>
  entries.reduce(withEntry, emptyStore());
const readings = (s: ExceptionStore) => s.reading.map((e) => e.reading);

test("a song is known by its URI, under its name and first artist", () => {
  const track = { title: "歌", artist: "歌手, 別人", uri: "spotify:track:1" };
  expect(songOf(track, emptyStore())).toEqual(song);
});

test("without a URI, a reading saved for the same song name lends its id", () => {
  const track = { title: "歌", artist: "歌手", uri: null };
  expect(songOf(track, store(entry("きみ", song))).id).toBe(song.id);
  expect(songOf(track, emptyStore()).id).toBe("title:歌 - 歌手");
});

test("finds what is saved for a word at each width", () => {
  const all = store(entry("くん"), entry("きみ", song), entry("あなた", song, spot));
  const found = savedFor(all, "君", song, spot);
  expect([found.part?.reading, found.song?.reading, found.everywhere?.reading]).toEqual([
    "あなた",
    "きみ",
    "くん",
  ]);
  // Another place, or another song, has only the wider ones.
  expect(savedFor(all, "君", song, spotOf("君と君", 3, 0)).part).toBeUndefined();
  expect(savedFor(all, "君", { id: "other", title: "" }, spot).song).toBeUndefined();
});

test("saving more widely than before drops the narrower reading that would hide it", () => {
  const before = store(entry("くん"), entry("きみ", song), entry("あなた", song, spot));
  const found = savedFor(before, "君", song, spot);
  expect(readings(savedWord(before, entry("ぼく"), found))).toEqual(["ぼく"]);
  expect(readings(savedWord(before, entry("ぼく", song), found))).toEqual(["くん", "ぼく"]);
  expect(readings(savedWord(before, entry("ぼく", song, spot), found))).toEqual([
    "くん",
    "きみ",
    "ぼく",
  ]);
});

test("a press picks the reading nearest to it", () => {
  const word = (left: number) => [
    { left, top: 0, right: left + 20, bottom: 10 },
    { left, top: 10, right: left + 20, bottom: 40 },
  ];
  expect(nearest([word(0), word(100)], 30, 20)).toBe(0);
  expect(nearest([word(0), word(100)], 80, 5)).toBe(1);
  expect(nearest([], 80, 5)).toBe(-1);
});
