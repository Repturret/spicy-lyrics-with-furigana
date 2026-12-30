import type { KanjiRun } from "./types.ts";

/**
 * Readings are set as <ruby> inside the element that already paints the lyric text. The words fill
 * with a background gradient clipped to their glyphs, so a reading inside one is filled by the
 * same sweep as the kanji under it, with nothing to measure or keep in step.
 */

const RUBY_CLASS = "SL_Furigana";
const LINE_TEXT_CLASS = "SL_LineText";
const HAS_FURIGANA_CLASS = "SL_HasFurigana";
// Rows shown inside the line under its text (a romanization, a translation): not lyric text.
const EXTRA_ROWS = ".RomanizedRow, .SL_Translation";

/** One element whose text can carry readings, and where that text sits in its line's text. */
export type Part = { element: HTMLElement; text: string; start: number };
export type LineView = { element: HTMLElement; text: string; parts: Part[] };

// The text an element was built with, which `textContent` no longer is once it carries readings.
const originalText = new WeakMap<HTMLElement, string>();

const textOf = (element: HTMLElement): string =>
  originalText.get(element) ?? element.textContent ?? "";

/**
 * The line's text out of its pieces. `joined` marks a piece that continues the previous one; the
 * others are separate words, shown apart, and get a space.
 */
export function joinPieces(pieces: { text: string; joined: boolean }[]): {
  text: string;
  starts: number[];
} {
  let text = "";
  const starts: number[] = [];
  for (const piece of pieces) {
    const before = text[text.length - 1];
    const after = piece.text[0];
    if (!piece.joined && before && after && !/\s/.test(before) && !/\s/.test(after)) text += " ";
    starts.push(text.length);
    text += piece.text;
  }
  return { text, starts };
}

// Small kana belong to the sound before them and are not split from it.
const SOUND_RE = /.[ぁぃぅぇぉゃゅょゎ]?/gu;

/** Shares a reading out over the characters it sits above, in proportion to how many each holds. */
export function splitReading(reading: string, weights: number[]): string[] {
  const sounds = reading.match(SOUND_RE) ?? [];
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let seen = 0;
  let from = 0;
  return weights.map((weight) => {
    seen += weight;
    const to = Math.round((sounds.length * seen) / total);
    const share = sounds.slice(from, to).join("");
    from = to;
    return share;
  });
}

/** Part of a run's reading over part of one element; `run` is the whole it was cut from. */
type Portion = {
  from: number;
  to: number;
  reading: string;
  run: { surface: string; reading: string; start: number };
};

function portionsByPart({ parts, text }: LineView, runs: KanjiRun[]): Portion[][] {
  const portions: Portion[][] = parts.map(() => []);
  for (const run of runs) {
    const over = parts
      .map((part, index) => ({
        index,
        from: Math.max(run.start - part.start, 0),
        to: Math.min(run.end - part.start, part.text.length),
      }))
      .filter((slice) => slice.to > slice.from);
    const shares = splitReading(
      run.reading,
      over.map((slice) => slice.to - slice.from)
    );
    over.forEach((slice, i) => {
      if (!shares[i]) return;
      portions[slice.index].push({
        from: slice.from,
        to: slice.to,
        reading: shares[i],
        run: {
          surface: text.slice(run.start, run.end),
          reading: run.reading,
          start: run.start,
        },
      });
    });
  }
  return portions;
}

function fill(element: HTMLElement, text: string, portions: Portion[]): void {
  originalText.set(element, text);
  const document = element.ownerDocument;
  if (portions.length === 0) {
    if (element.firstElementChild) element.textContent = text;
    return;
  }
  const content = document.createDocumentFragment();
  let at = 0;
  for (const { from, to, reading, run } of portions) {
    if (from > at) content.append(text.slice(at, from));
    const ruby = document.createElement("ruby");
    ruby.className = RUBY_CLASS;
    // For editing: a reading shared over several elements is corrected as the one word it is.
    ruby.dataset.surface = run.surface;
    ruby.dataset.reading = run.reading;
    ruby.dataset.start = String(run.start);
    const rt = document.createElement("rt");
    rt.textContent = reading;
    ruby.append(text.slice(from, to), rt);
    content.append(ruby);
    at = to;
  }
  if (at < text.length) content.append(text.slice(at));
  element.replaceChildren(content);
}

const lyricNodes = (line: HTMLElement): ChildNode[] =>
  [...line.childNodes].filter(
    (node) => !(node as Element).matches?.(EXTRA_ROWS)
  );

// A line without word elements is a flex container, where loose text and ruby would each become an
// item of their own and stop wrapping as one sentence. One span keeps it a single item.
function lineTextHolder(line: HTMLElement): HTMLElement {
  const existing = line.querySelector<HTMLElement>(`:scope > .${LINE_TEXT_CLASS}`);
  if (existing) return existing;
  const holder = line.ownerDocument.createElement("span");
  holder.className = LINE_TEXT_CLASS;
  const nodes = lyricNodes(line);
  holder.textContent = nodes.map((node) => node.textContent).join("");
  nodes.forEach((node) => node.remove());
  line.prepend(holder);
  return holder;
}

/** The pieces of one rendered lyric line. */
export function readLine(line: HTMLElement): LineView {
  const words = line.querySelectorAll<HTMLElement>(".word, .letterGroup");
  if (words.length === 0) {
    const holder = line.querySelector<HTMLElement>(`:scope > .${LINE_TEXT_CLASS}`);
    const text = holder
      ? textOf(holder)
      : lyricNodes(line)
          .map((node) => node.textContent)
          .join("");
    return { element: line, text, parts: [{ element: line, text, start: 0 }] };
  }

  const pieces: { element: HTMLElement; text: string; joined: boolean }[] = [];
  let joined = false;
  for (const word of words) {
    if (word.classList.contains("letterGroup")) {
      word.querySelectorAll<HTMLElement>(":scope > .letter").forEach((letter, index) => {
        pieces.push({ element: letter, text: textOf(letter), joined: joined || index > 0 });
      });
    } else {
      pieces.push({ element: word, text: textOf(word), joined });
    }
    joined = word.classList.contains("PartOfWord");
  }

  const { text, starts } = joinPieces(pieces);
  return {
    element: line,
    text,
    parts: pieces.map((piece, i) => ({
      element: piece.element,
      text: piece.text,
      start: starts[i],
    })),
  };
}

/** Sets a line's readings, replacing any it has. An empty list leaves the line as it was built. */
export function renderReadings(view: LineView, runs: KanjiRun[]): void {
  const portions = portionsByPart(view, runs);
  view.parts.forEach((part, i) => {
    const isLine = part.element === view.element;
    if (isLine && portions[i].length === 0 && !view.element.querySelector(`.${LINE_TEXT_CLASS}`))
      return;
    fill(isLine ? lineTextHolder(view.element) : part.element, part.text, portions[i]);
  });
  view.element.classList.toggle(HAS_FURIGANA_CLASS, runs.length > 0);
}
