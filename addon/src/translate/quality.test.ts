import { describe, expect, test } from "bun:test";
import { hasTranslationDefect } from "./quality.ts";

const source = "主観？エビデンスプリーズ！";

describe("a translation with source text left in it", () => {
  test("is rejected for kanji alone", () => {
    expect(hasTranslationDefect(source, "主観？에비던스 플리즈!", "ko")).toBe(true);
    expect(hasTranslationDefect("圏外の君", "圏外 of you", "en")).toBe(true);
  });

  test("is accepted once every word is translated", () => {
    expect(hasTranslationDefect(source, "주관? 에비던스 플리즈!", "ko")).toBe(false);
  });

  test("keeps Han where the target language is written in it", () => {
    expect(hasTranslationDefect("主観？", "主观？", "zh-CN")).toBe(false);
  });
});
