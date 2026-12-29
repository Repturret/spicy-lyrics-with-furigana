/** One kanji run in a line: its character range and kana reading. */
export type KanjiRun = { start: number; end: number; reading: string };

export type Token = { surface_form: string; reading?: string };
