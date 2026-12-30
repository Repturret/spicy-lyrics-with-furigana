import { KANA_RE } from "../../../src/utils/Lyrics/Furigana/kana.ts";
import type { KanjiRun } from "../../../src/utils/Lyrics/Furigana/types.ts";
import { readLine, renderReadings } from "../../../src/utils/Lyrics/Furigana/ruby.ts";
import type { Candidate } from "./find.ts";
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
    const element = make("div", line.text ? "line" : "line gap", line.text || "♪");
    // Chinese characters take their Japanese shapes, whatever the phone's language is.
    if (japanese) element.lang = "ja";
    element.addEventListener("click", () => onTap(line));
    return element;
  });
  container.classList.toggle("untimed", lines.every((line) => line.start === undefined));
  container.replaceChildren(...elements);
  return elements;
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
    KANA_RE.test(candidate.syncedLyrics || candidate.plainLyrics) ? "일본어" : "",
  ]
    .filter(Boolean)
    .join(" · ");
