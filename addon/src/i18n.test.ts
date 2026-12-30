import { beforeEach, describe, expect, test } from "bun:test";
import { language, languageChoice, MESSAGES, setLanguageChoice, t } from "./i18n.ts";
import { loadSettings, saveSettings, setDefaultTarget } from "./settings.ts";

const stored = new Map<string, string>();
let locale = "en";
(globalThis as any).Spicetify = {
  LocalStorage: {
    get: (key: string) => stored.get(key) ?? null,
    set: (key: string, value: string) => stored.set(key, value),
  },
  Locale: { getLocale: () => locale },
};

beforeEach(() => {
  stored.clear();
  locale = "en";
  setDefaultTarget("ko");
});

describe("the interface language", () => {
  test.each([
    ["ko", "ko"],
    ["ko-KR", "ko"],
    ["ja", "ja"],
    ["en", "en"],
    ["fr-FR", "en"],
  ])("follows a Spotify set to %s with %s", (spotify, expected) => {
    locale = spotify;
    expect(languageChoice()).toBe("auto");
    expect(language()).toBe(expected as any);
  });

  test("keeps a chosen language whatever Spotify's is", () => {
    setLanguageChoice("ja");
    locale = "ko";
    expect(languageChoice()).toBe("ja");
    expect(language()).toBe("ja");
  });
});

describe("messages", () => {
  test("are given in the current language, with their values filled in", () => {
    setLanguageChoice("ko");
    expect(t("editor.title", { word: "恋" })).toBe("읽기 수정: 恋");
    setLanguageChoice("en");
    expect(t("editor.title", { word: "恋" })).toBe("Edit reading: 恋");
    setLanguageChoice("ja");
    expect(t("editor.title", { word: "恋" })).toBe("読みの修正: 恋");
  });

  test("leave a value's own braces and dollar signs alone", () => {
    setLanguageChoice("en");
    expect(t("editor.title", { word: "$& {word}" })).toBe("Edit reading: $& {word}");
  });

  test("have every language, asking for the same values", () => {
    const asked = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [key, texts] of Object.entries(MESSAGES)) {
      for (const each of ["ko", "en", "ja"] as const) {
        expect(`${key} ${each} ${!!texts[each]}`).toBe(`${key} ${each} true`);
        expect([key, each, asked(texts[each])]).toEqual([key, each, asked(texts.ko)]);
      }
      expect([key, /[가-힣]/.test(texts.en + texts.ja)]).toEqual([key, false]);
    }
  });
});

describe("the translation language", () => {
  test("starts as the default it was given", () => {
    setDefaultTarget("ja");
    expect(loadSettings().target).toBe("ja");
  });

  test("stays the saved one", () => {
    saveSettings({ ...loadSettings(), target: "fr" });
    setDefaultTarget("ja");
    expect(loadSettings().target).toBe("fr");
  });
});
