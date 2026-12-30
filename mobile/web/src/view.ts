import { KANA_RE } from "../../../lyrics-furigana/src/engine/kana.ts";
import type { KanjiRun } from "../../../lyrics-furigana/src/engine/types.ts";
import { readLine, renderReadings } from "../../../lyrics-furigana/src/engine/ruby.ts";
import { type Candidate, linesOf } from "./find.ts";
import type { Line } from "./lrc.ts";

export function make<T extends keyof HTMLElementTagNameMap>(
  tag: T,
  className = "",
  text = ""
): HTMLElementTagNameMap[T] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

export function button(label: string, action: () => void, className = ""): HTMLButtonElement {
  const element = make("button", className, label);
  element.type = "button";
  element.addEventListener("click", action);
  return element;
}

export const isJapanese = (lines: Line[]): boolean => lines.some((line) => KANA_RE.test(line.text));

export function renderLines(
  container: HTMLElement,
  lines: Line[],
  onTap: (line: Line) => void
): HTMLElement[] {
  const japanese = isJapanese(lines);
  const elements = lines.map((line) => {
    const element = make("div", line.text ? "line" : "line gap", line.words ? "" : line.text || "♪");
    // One element a word, so each can be filled in its turn. The pieces join without spaces of
    // their own: the line's are inside them.
    if (line.words) {
      element.classList.add("worded");
      element.classList.toggle("estimated", !!line.estimated);
      element.append(...line.words.map((word) => make("span", "word PartOfWord", word.text)));
    }
    // Chinese characters take their Japanese shapes, whatever the phone's language is.
    if (japanese) element.lang = "ja";
    element.addEventListener("click", () => onTap(line));
    return element;
  });
  container.classList.toggle("untimed", lines.every((line) => line.start === undefined));
  container.replaceChildren(...elements);
  return elements;
}

/**
 * How far below a line's top the middle of its first row of lyrics is. Readings above the row,
 * further rows of a wrapped line and the translation do not count.
 */
export function firstRowCentre(line: HTMLElement): number {
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.textContent && !node.parentElement.closest("rt, .SL_Translation")
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });
  const text = walker.nextNode();
  if (!text) return line.offsetHeight / 2;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, 1);
  const row = range.getBoundingClientRect();
  return (row.top + row.bottom) / 2 - line.getBoundingClientRect().top;
}

export const setReadings = (element: HTMLElement, runs: KanjiRun[]): void =>
  renderReadings(readLine(element), runs);

const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

/** How a search result is told apart from the others. */
export const describe = (candidate: Candidate): string =>
  [
    clock(candidate.duration),
    candidate.syncedLyrics ? "싱크" : "싱크 없음",
    linesOf(candidate).some((line) => line.words && !line.estimated) ? "단어" : "",
    KANA_RE.test(candidate.syncedLyrics || candidate.plainLyrics) ? "일본어" : "",
  ]
    .filter(Boolean)
    .join(" · ");
