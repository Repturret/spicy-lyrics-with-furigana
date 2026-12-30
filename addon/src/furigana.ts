import { KANA_RE, KANJI_RE } from "../../src/utils/Lyrics/Furigana/kana.ts";
import { applyExceptions, type Song } from "../../src/utils/Lyrics/Furigana/exceptions.ts";
import { withPairs } from "../../src/utils/Lyrics/Furigana/pairs.ts";
import {
  lineReadings,
  normalizeDigitsForTokenizer,
} from "../../src/utils/Lyrics/Furigana/readings.ts";
import { romanizeLines } from "../../src/utils/Lyrics/Furigana/romaji.ts";
import { readLine, renderReadings } from "../../src/utils/Lyrics/Furigana/ruby.ts";
import { onReadings, readingsFor, requestReadings, resetReadings } from "./ai.ts";
import { getExceptions, onExceptionsChange } from "./exceptions.ts";
import { rescan, SONG } from "./lines.ts";
import { playingSong } from "./song.ts";
import { loadTokenizer, type Tokenizer } from "./tokenizer.ts";

/** Readings for lyrics another extension renders. */

const ROMAJI_DELAY_MS = 200;

// Kanji alone could be Chinese: a song is read as Japanese once any of its lines has kana. Lines
// seen before that wait.
type Lyrics = { japanese: boolean; waiting: Set<HTMLElement>; song: Song | undefined };
const songs = new WeakMap<Element, Lyrics>();
// Kept per line: one scrolled out of view is no longer inside its song.
const lineSongs = new WeakMap<HTMLElement, Song>();

/** What each line shows: its text, and which readings. */
type Shown = { text: string; readings: string };
const annotated = new WeakMap<HTMLElement, Shown>();
let lines = new Set<HTMLElement>();

let enabled = true;
let tokenizer: Tokenizer | undefined;
const unread = new Set<HTMLElement>();
const unchecked = new Set<HTMLElement>();
const romanizations = new Map<string, string>();
let romajiTimer: ReturnType<typeof setTimeout> | undefined;

function lyricsOf(line: HTMLElement): Lyrics | undefined {
  const container = line.closest(SONG);
  if (!container) return undefined;
  let lyrics = songs.get(container);
  if (!lyrics) {
    // The container is built anew for each song, while that song is the one playing.
    lyrics = { japanese: false, waiting: new Set(), song: playingSong() };
    songs.set(container, lyrics);
  }
  return lyrics;
}

/** The song a line on screen belongs to. */
export const songOfLine = (line: HTMLElement): Song | undefined => lineSongs.get(line);

/** The line's position in its song, which the list's row around it is numbered with. */
export function positionOfLine(line: HTMLElement): number | undefined {
  const row = line.parentElement?.closest("[data-index]");
  return row ? Number(row.getAttribute("data-index")) : undefined;
}

const tokensFor = (text: string) => tokenizer.tokenize(normalizeDigitsForTokenizer(text));

function load(): void {
  loadTokenizer().then(
    (loaded) => {
      tokenizer = loaded;
      const queued = [...unread];
      unread.clear();
      queued.forEach(annotate);
    },
    (error) => console.warn("[spicy-furigana] dictionary unavailable", error)
  );
}

// Every source there is for this text so far, in order of trust: the dictionary, the romanization,
// the model, the user. Worked out afresh each time, so one that arrives late never undoes a better
// one.
function runsFor(text: string, line: HTMLElement) {
  const local = lineReadings(text, tokensFor(text), romanizations.get(text));
  const pairs = readingsFor(text);
  const found = pairs ? withPairs(text, local, pairs) : local;
  return applyExceptions(
    text,
    found,
    getExceptions(),
    lineSongs.get(line)?.id,
    positionOfLine(line)
  );
}

function draw(line: HTMLElement): void {
  const view = readLine(line);
  const runs = runsFor(view.text, line);
  const readings = runs.map((run) => `${run.start}-${run.end}:${run.reading}`).join(" ");
  const done = annotated.get(line);
  const intact = !readings || line.querySelector("ruby");
  if (done?.text === view.text && done.readings === readings && intact) return;
  renderReadings(view, runs);
  annotated.set(line, { text: view.text, readings });
  lines.add(line);
}

function annotate(line: HTMLElement): void {
  if (!enabled) return;
  if (!tokenizer) {
    unread.add(line);
    load();
    return;
  }
  draw(line);
  const { text } = readLine(line);
  requestReadings(text);

  if (romanizations.has(text)) return;
  unchecked.add(line);
  clearTimeout(romajiTimer);
  romajiTimer = setTimeout(crossCheck, ROMAJI_DELAY_MS);
}

async function crossCheck(): Promise<void> {
  const batch = [...unchecked];
  unchecked.clear();
  const romanized = await romanizeLines(batch.map((line) => readLine(line).text));
  for (const [text, romaji] of romanized) romanizations.set(text, romaji);
  if (enabled) batch.forEach(draw);
}

function redraw(): void {
  if (enabled && tokenizer) lines.forEach(draw);
}

onReadings(redraw);
onExceptionsChange(redraw);

/** Drops the model's readings and asks again under the settings as they are now. */
export function reloadReadings(): void {
  resetReadings();
  for (const line of lines) annotated.delete(line);
  rescan();
}

export function processFurigana(line: HTMLElement): void {
  if (!enabled) return;
  const lyrics = lyricsOf(line);
  if (!lyrics) return;
  if (lyrics.song) lineSongs.set(line, lyrics.song);
  const view = readLine(line);

  const done = annotated.get(line);
  if (done?.text === view.text && (!done.readings || line.querySelector("ruby"))) return;

  if (!lyrics.japanese && KANA_RE.test(view.text)) {
    lyrics.japanese = true;
    const waiting = [...lyrics.waiting];
    lyrics.waiting.clear();
    waiting.forEach(annotate);
  }
  if (!KANJI_RE.test(view.text)) return;
  if (lyrics.japanese) annotate(line);
  else lyrics.waiting.add(line);
}

export function setFurigana(on: boolean): void {
  if (enabled === on) return;
  enabled = on;
  if (on) {
    rescan();
    return;
  }
  for (const line of lines) {
    renderReadings(readLine(line), []);
    annotated.delete(line);
  }
  lines = new Set();
  unread.clear();
  unchecked.clear();
}

/** Forgets lines that left the page with an earlier song. */
export function prune(): void {
  for (const line of lines) {
    if (!line.closest(SONG)?.isConnected) lines.delete(line);
  }
}
