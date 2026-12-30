import { describe, expect, test } from "bun:test";
import { locate } from "./timing.ts";
import { keyOf, type SongLine } from "./song.ts";

const song: SongLine[] = ["verse one", "chorus", "chorus", "verse two", "chorus", "chorus"].map(
  (text, i) => ({ text, romanized: text, start: i * 1000 })
);
const starts = (rows: [number, string][]) =>
  locate(
    song,
    rows.map(([index, text]) => ({ index, key: keyOf(text) }))
  ).map((line) => line?.start);

describe("matching rows on screen to the stored song", () => {
  test("tells repeats apart by their neighbours, past a break", () => {
    // Two breaks come before these rows, so each row's number is two ahead.
    expect(starts([[5, "verse two"], [6, "chorus"], [7, "chorus"]])).toEqual([3000, 4000, 5000]);
  });

  test("works from the top of the song", () => {
    // A break opens the song, so the first line is row 1.
    expect(starts([[1, "verse one"], [2, "chorus"], [3, "chorus"]])).toEqual([0, 1000, 2000]);
  });

  test("leaves a line it does not know", () => {
    expect(starts([[0, "not in the song"]])).toEqual([undefined]);
  });
});
