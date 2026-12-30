import { expect, test } from "bun:test";
import { type Candidate, cleanTitle, findLyrics, linesOf, rank } from "./find.ts";

const candidate = (id: number, over: Partial<Candidate> = {}): Candidate => ({
  id,
  trackName: "曲",
  artistName: "歌手",
  duration: 200,
  instrumental: false,
  syncedLyrics: "[00:01.00]kimi",
  plainLyrics: "kimi",
  ...over,
});
const ids = (list: Candidate[]) => list.map((entry) => entry.id);
const japanese = { syncedLyrics: "[00:01.00]きみ" };

test("ranks timed, right length, Japanese, word timed, closest - in that order", () => {
  const list = [
    candidate(1, { syncedLyrics: null, plainLyrics: "きみ" }),
    candidate(2, { ...japanese, duration: 230, hasWordSync: true }),
    candidate(3),
    candidate(4, { ...japanese, duration: 202 }),
    candidate(5, { ...japanese, duration: 201 }),
    candidate(6, { ...japanese, duration: 202, hasWordSync: true }),
  ];
  expect(ids(rank(list, 200_000))).toEqual([6, 5, 4, 3, 2, 1]);
});

test("leaves out instrumentals and empty results", () => {
  const list = [
    candidate(1, { instrumental: true }),
    candidate(2, { syncedLyrics: null, plainLyrics: null }),
    candidate(3),
  ];
  expect(ids(rank(list, 200_000))).toEqual([3]);
});

test("cuts version notes off a title", () => {
  expect(cleanTitle("曲 - From THE FIRST TAKE")).toBe("曲");
  expect(cleanTitle("曲 (feat. 誰か)")).toBe("曲");
  expect(cleanTitle("曲（TV size）")).toBe("曲");
  expect(cleanTitle("(曲)")).toBe("(曲)");
});

const answers = (byQuery: (url: URL) => Candidate[] | number) => {
  const asked: URL[] = [];
  const get = (async (input: any) => {
    const url = new URL(String(input));
    asked.push(url);
    const found = byQuery(url);
    return typeof found === "number"
      ? new Response("", { status: found })
      : Response.json(found);
  }) as typeof fetch;
  return { asked, get };
};
const song = { title: "曲 - Remastered", artist: "Singer", durationMs: 200_000 };

test("asks by title and artist first", async () => {
  const { asked, get } = answers(() => [candidate(1)]);
  const found = await findLyrics(song, get);
  expect(ids(found.candidates)).toEqual([1]);
  expect(found.byTitleOnly).toBe(false);
  expect(asked.length).toBe(1);
  expect(asked[0].searchParams.get("track_name")).toBe("曲");
  expect(asked[0].searchParams.get("artist_name")).toBe("Singer");
});

test("falls back to the title alone, keeping only songs of the same length", async () => {
  const { get } = answers((url) =>
    url.searchParams.has("artist_name")
      ? []
      : [candidate(1, { duration: 240 }), candidate(2, { duration: 198 })]
  );
  const found = await findLyrics(song, get);
  expect(ids(found.candidates)).toEqual([2]);
  expect(found.byTitleOnly).toBe(true);
});

test("a failing request is an error, not an empty result", async () => {
  const { get } = answers(() => 503);
  expect(findLyrics(song, get)).rejects.toThrow("503");
});

test("a result's lines are its timed ones when it has them", () => {
  expect(linesOf(candidate(1))).toEqual([
    {
      start: 1000,
      text: "kimi",
      words: [{ text: "kimi", at: 1000 }],
      end: 1000 + 4 * 600,
      estimated: true,
    },
  ]);
  expect(linesOf(candidate(1, { syncedLyrics: null }))).toEqual([{ start: undefined, text: "kimi" }]);
});

test("of the word timed, one split throughout comes before one split here and there", () => {
  const lines = (split: number) =>
    `lines:\n${[0, 1, 2, 3, 4]
      .map(
        (i) =>
          `- text: ab\n  words:\n${(i < split ? ["a", "b"] : ["ab"]).map((w) => `  - text: ${w}\n    start_ms: 0\n`).join("")}`
      )
      .join("")}`;
  const timed = (id: number, split: number, duration: number) =>
    candidate(id, { ...japanese, duration, hasWordSync: true, lyricsfile: lines(split) });
  const list = [timed(1, 0, 200), candidate(2, japanese), timed(3, 1, 201), timed(4, 4, 202)];
  expect(ids(rank(list, 200_000))).toEqual([4, 3, 1, 2]);
});
