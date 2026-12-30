import { describe, expect, test } from "bun:test";
import { alreadyIn, hasTranslationDefect } from "./quality.ts";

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

describe("a line already in the target language", () => {
  test("is one written wholly in its letters", () => {
    expect(alreadyIn("너를 사랑해, 1000번!", "ko")).toBe(true);
    expect(alreadyIn("君が好き", "ja")).toBe(true);
  });

  test("is not one that mixes in another language", () => {
    expect(alreadyIn("너를 love 해", "ko")).toBe(false);
    expect(alreadyIn("君がいない", "ko")).toBe(false);
    expect(alreadyIn("I love you", "ko")).toBe(false);
  });

  test("is not guessed where letters do not tell the language", () => {
    // All kanji could be Chinese, and Latin letters any of many languages.
    expect(alreadyIn("永遠", "ja")).toBe(false);
    expect(alreadyIn("I love you", "en")).toBe(false);
    expect(alreadyIn("！？", "ko")).toBe(false);
  });
});
