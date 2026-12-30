import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";
import { loadSettings } from "../../../lyrics-furigana/src/settings.ts";
import { translateSong } from "../../../lyrics-furigana/src/translate/pipeline.ts";
import { readingsForLines } from "../../../lyrics-furigana/src/translate/readings.ts";
import { forgetSong } from "./forget.ts";

// Made-up lines; the services are stood in for, and count what they are asked.
const one = ["そらをみた", "空がきれい"];
const other = ["うみをみた", "海がきれい"];
const settings = { ...loadSettings(), provider: "openai" as const, keys: { openai: "k" }, revision: false };
const config = { provider: "openai" as const, apiKey: "k", model: "gpt-4o-mini" };

let asked: string[] = [];
const real = { fetch: globalThis.fetch, spicetify: (globalThis as any).Spicetify };
beforeAll(() => {
  const stored = new Map<string, string>();
  (globalThis as any).Spicetify = {
    LocalStorage: { get: (k: string) => stored.get(k) ?? null, set: (k: string, v: string) => stored.set(k, v) },
  };
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(input?.url ?? input);
    if (url.includes("translate.googleapis.com")) {
      asked.push("google");
      const rows = new URL(url).searchParams.get("q").split("\n");
      return Response.json([[[rows.map((_, i) => `구글 ${i}`).join("\n")]]]);
    }
    const body = JSON.parse(init?.body ?? (await input.text()));
    const [system, user] = body.messages.map((m: any) => m.content);
    const furigana = /furigana/.test(system);
    asked.push(furigana ? "readings" : "model");
    const data = JSON.parse(user.slice(user.search(/[[{]/)));
    const lines: any[] = Array.isArray(data) ? data : (data.lines ?? Object.values(data).find(Array.isArray));
    const content = JSON.stringify({
      lines: furigana ? lines.map(() => []) : lines.map((l, i) => ({ id: l.id ?? i, text: `모델 ${i}` })),
    });
    return Response.json({ choices: [{ message: { content } }] });
  }) as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = real.fetch;
  (globalThis as any).Spicetify = real.spicetify;
});
beforeEach(() => (asked = []));

const play = async (lines: string[]) => {
  asked = [];
  await translateSong(lines, [], settings, () => {}, (error) => {
    throw error;
  });
  await readingsForLines(config, lines.filter((line) => /[一-龯]/.test(line)));
  return asked;
};

test("forgets what was stored for one song, so it is asked for again, and keeps the rest", async () => {
  expect(await play(one)).toEqual(["google", "model", "readings"]);
  await play(other);
  expect(await play(one)).toEqual([]);

  forgetSong(one, settings);

  expect(await play(other)).toEqual([]);
  expect(await play(one)).toEqual(["google", "model", "readings"]);
});
