import { KANA_RE, KANJI_RE } from "../../src/utils/Lyrics/Furigana/kana.ts";
import {
  lineReadings,
  normalizeDigitsForTokenizer,
} from "../../src/utils/Lyrics/Furigana/readings.ts";
import { romanizeLines } from "../../src/utils/Lyrics/Furigana/romaji.ts";
import { readLine, renderReadings } from "../../src/utils/Lyrics/Furigana/ruby.ts";
import css from "../../src/css/Lyrics/Furigana.css";
import { loadTokenizer, type Tokenizer } from "./tokenizer.ts";

/**
 * Readings for lyrics another extension renders. Lines are picked up as they appear on screen: the
 * list is virtualized, so most of a song's lines only exist once they are scrolled to.
 */

const LINE = "#SpicyLyricsPage .LyricsContent .line:not(.musical-line)";
const SONG = ".SpicyLyricsScrollContainer";
const STYLE_ID = "spicy-furigana-style";
const ROMAJI_DELAY_MS = 200;

// Kanji alone could be Chinese: a song is read as Japanese once any of its lines has kana. Lines
// seen before that wait.
type Song = { japanese: boolean; waiting: Set<HTMLElement> };
const songs = new WeakMap<Element, Song>();

/** The text each line's readings were set for. */
const annotated = new WeakMap<HTMLElement, { text: string; hasReadings: boolean }>();
let lines = new Set<HTMLElement>();
const documents = new Set<Document>();

let enabled = true;
let tokenizer: Tokenizer | undefined;
const unread = new Set<HTMLElement>();
const unchecked = new Set<HTMLElement>();
let romajiTimer: ReturnType<typeof setTimeout> | undefined;

function songOf(line: HTMLElement): Song | undefined {
  const container = line.closest(SONG);
  if (!container) return undefined;
  let song = songs.get(container);
  if (!song) {
    song = { japanese: false, waiting: new Set() };
    songs.set(container, song);
  }
  return song;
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

function annotate(line: HTMLElement): void {
  if (!enabled) return;
  if (!tokenizer) {
    unread.add(line);
    load();
    return;
  }
  const view = readLine(line);
  const runs = lineReadings(view.text, tokensFor(view.text));
  renderReadings(view, runs);
  annotated.set(line, { text: view.text, hasReadings: runs.length > 0 });
  lines.add(line);

  unchecked.add(line);
  clearTimeout(romajiTimer);
  romajiTimer = setTimeout(crossCheck, ROMAJI_DELAY_MS);
}

async function crossCheck(): Promise<void> {
  const batch = [...unchecked].map((line) => ({ line, text: readLine(line).text }));
  unchecked.clear();
  const romanized = await romanizeLines(batch.map(({ text }) => text));
  for (const { line, text } of batch) {
    const romaji = romanized.get(text);
    const view = readLine(line);
    if (!enabled || !romaji || view.text !== text) continue;
    const runs = lineReadings(text, tokensFor(text), romaji);
    renderReadings(view, runs);
    annotated.set(line, { text, hasReadings: runs.length > 0 });
  }
}

function process(line: HTMLElement): void {
  if (!enabled) return;
  const song = songOf(line);
  if (!song) return;
  const view = readLine(line);

  const done = annotated.get(line);
  if (done?.text === view.text && (!done.hasReadings || line.querySelector("ruby"))) return;

  if (!song.japanese && KANA_RE.test(view.text)) {
    song.japanese = true;
    const waiting = [...song.waiting];
    song.waiting.clear();
    waiting.forEach(annotate);
  }
  if (!KANJI_RE.test(view.text)) return;
  if (song.japanese) annotate(line);
  else song.waiting.add(line);
}

function scan(node: Element): void {
  if (node.matches(LINE)) process(node as HTMLElement);
  else node.querySelectorAll<HTMLElement>(LINE).forEach(process);
}

/** Watches one window's lyrics: the main one, or the popup lyrics window. */
export function watchDocument(document: Document): void {
  if (documents.has(document)) return;
  documents.add(document);

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = css as unknown as string;
  document.head.appendChild(style);

  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) scan(node as Element);
      }
    }
    // A closed popup's document is gone with its window.
    for (const seen of documents) if (!seen.defaultView) documents.delete(seen);
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
}

export function setFurigana(on: boolean): void {
  if (enabled === on) return;
  enabled = on;
  if (on) {
    documents.forEach((document) => scan(document.body));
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
