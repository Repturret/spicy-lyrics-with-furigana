/** Hiragana or katakana - a script no language other than Japanese uses. */
export const KANA_RE = /[぀-ゟァ-ヺーヽヾㇰ-ㇿ]/;
export const KANJI_RE = /[一-龯㐀-䶿豈-﫿々〇〻]/;
export const LATIN_RE = /[a-z]/i;

export const isKanjiish = (ch: string): boolean => KANJI_RE.test(ch);

export function katakanaToHiragana(input: string): string {
  return input.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}
