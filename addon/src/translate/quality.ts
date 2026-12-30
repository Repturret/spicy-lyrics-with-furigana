/**
 * A line that needs no translating: every letter of it belongs to the target language. Only said of
 * languages their letters give away; a line with another language mixed in is still translated.
 */
export function alreadyIn(text: string, targetLanguage: string): boolean {
  const letters = text.match(/\p{L}/gu);
  if (!letters) return false;
  if (/^ko/i.test(targetLanguage)) {
    return letters.every((letter) => /\p{Script=Hangul}/u.test(letter));
  }
  if (/^ja/i.test(targetLanguage)) {
    // Kana marks it as Japanese; kanji alone could as well be Chinese. ー is a letter of neither script.
    return (
      /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text) &&
      letters.every((letter) => /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}ー々]/u.test(letter))
    );
  }
  return false;
}

/**
 * A "translation" that is still the source line: the model echoed it (often respacing it a little,
 * so an exact-match check misses it) rather than translating, typically for a line wrapped in 「」
 * or quotation marks. Judged by script, since the target language's own script is not known here -
 * mostly kana/Han coming back out for a Japanese line headed to a non-CJK language is untranslated.
 */
export function looksUntranslated(source: string, translated: string, targetLanguage: string): boolean {
  const cjkChar = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
  const cjkChars = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu;
  if (!cjkChar.test(source) || /^(ja|zh)/i.test(targetLanguage)) return false;
  const letters = translated.match(/\p{L}/gu)?.length ?? 0;
  const cjk = translated.match(cjkChars)?.length ?? 0;
  return letters > 0 && cjk / letters > 0.5;
}

/**
 * A model answer that must not reach the screen: the source line echoed back, source-language kana or
 * Han left inside a translation headed for a non-CJK-script language, or a stray placeholder token
 * (DONT_USE, NO_TRANSLATION) where text should be. Names the model chose to leave as they are fall to
 * this too: a line that is retried or kept as Google's is better than one with half its words missing.
 */
export function hasTranslationDefect(source: string, translated: string, targetLanguage: string): boolean {
  if (looksUntranslated(source, translated, targetLanguage)) return true;
  if (/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/.test(translated)) return true;
  if (/^(ja|zh)/i.test(targetLanguage)) return false;
  // Kanji counts too: a single word left as it was is still a hole in the line.
  return (
    /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(translated) &&
    /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(source)
  );
}

/** A rewrite that is far shorter or longer than its draft has lost or invented meaning. */
export function driftedFromDraft(draft: string, revised: string): boolean {
  const size = (text: string): number => text.replace(/[^\p{L}\p{N}]/gu, "").length;
  const before = size(draft);
  const after = size(revised);
  if (before === 0) return false;
  const ratio = after / before;
  return ratio < 0.6 || ratio > 1.6;
}
