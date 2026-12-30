import { readLine } from "../../src/utils/Lyrics/Furigana/ruby.ts";
import { forEachDocument } from "./lines.ts";
import { cachedSong, keyOf, type SongLine } from "./song.ts";

/**
 * Marks the translation of a line that is about to be sung, so it can start brightening before the
 * line does. What is on screen says which line is being sung, not which is next, so the start times
 * come from the stored lyrics.
 */

export const SOON_CLASS = "SL_Soon";

const LEAD_MS = 500;
// The mark outlasts the start a little, so it is still there when the line is marked as sung.
const HOLD_MS = 300;
const TICK_MS = 100;
const RETRY_MS = 2000;

export type Row = { index: number; key: string };

/**
 * The stored line behind each row on screen. A row's number counts the song's lines and also the
 * breaks between them, so it runs ahead of the line's place in the song by the breaks passed. The
 * lead most rows agree on settles which of a repeated line each row is.
 */
export function locate(song: SongLine[], rows: Row[]): (SongLine | undefined)[] {
  const places = new Map<string, number[]>();
  song.forEach((line, place) => {
    for (const key of new Set([keyOf(line.text), keyOf(line.romanized)])) {
      places.set(key, [...(places.get(key) ?? []), place]);
    }
  });

  const votes = new Map<number, number>();
  for (const { index, key } of rows) {
    for (const place of places.get(key) ?? []) {
      if (place <= index) votes.set(index - place, (votes.get(index - place) ?? 0) + 1);
    }
  }
  let ahead = 0;
  let most = 0;
  for (const [lead, count] of votes) {
    if (count > most || (count === most && lead < ahead)) [ahead, most] = [lead, count];
  }

  return rows.map(({ index, key }) => {
    const off = (place: number) => Math.abs(index - ahead - place);
    const [place] = [...(places.get(key) ?? [])].sort((a, b) => off(a) - off(b));
    return place === undefined ? undefined : song[place];
  });
}

let stored: { uri: string; lines: SongLine[] } | undefined;
let asked = 0;

/** The playing song's lines, or none until they have been read. */
function playingLines(): SongLine[] {
  const uri = Spicetify.Player?.data?.item?.uri;
  if (!uri) return [];
  if (stored?.uri === uri) return stored.lines;
  if (Date.now() - asked >= RETRY_MS) {
    asked = Date.now();
    cachedSong(uri).then((lines) => {
      if (lines.length > 0) stored = { uri, lines };
    });
  }
  return [];
}

const keys = new WeakMap<HTMLElement, string>();

function keyOfLine(line: HTMLElement): string {
  let key = keys.get(line);
  if (key === undefined) keys.set(line, (key = keyOf(readLine(line).text)));
  return key;
}

function mark(document: Document): void {
  const translations = document.querySelectorAll<HTMLElement>(
    "#SpicyLyricsPage .LyricsContent .line > .SL_Translation"
  );
  if (translations.length === 0) return;
  const song = playingLines();
  if (song.length === 0) return;

  const lines = [
    ...document.querySelectorAll<HTMLElement>(
      "#SpicyLyricsPage .LyricsContent [data-index] > .line:not(.musical-line)"
    ),
  ];
  const found = locate(
    song,
    lines.map((line) => ({
      index: Number(line.parentElement.dataset.index),
      key: keyOfLine(line),
    }))
  );
  const position = Spicetify.Player.getProgress();
  lines.forEach((line, i) => {
    const start = found[i]?.start;
    const soon = start !== undefined && position >= start - LEAD_MS && position < start + HOLD_MS;
    line.querySelector(":scope > .SL_Translation")?.classList.toggle(SOON_CLASS, soon);
  });
}

export function watchTiming(): void {
  setInterval(() => forEachDocument(mark), TICK_MS);
}
