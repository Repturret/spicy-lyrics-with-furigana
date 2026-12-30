import type { Line } from "./lrc.ts";

/** The line being sung at a position: the last one that has begun, or -1. */
export function currentIndex(lines: Line[], positionMs: number): number {
  let current = -1;
  for (let i = 0; i < lines.length; i++) {
    const { start } = lines[i];
    if (start === undefined || start > positionMs) break;
    current = i;
  }
  return current;
}

// How far above the middle the current line sits, in usual line heights.
const LINES_ABOVE_MIDDLE = 1.5;

/**
 * How far to scroll so the current line is in its place, above the middle. Near the start of a song
 * that would be above the top, so the lines stay where they are until the singing reaches the place.
 */
export function scrollTarget(
  lineTop: number,
  lineHeight: number,
  viewHeight: number,
  usual: number
): number {
  const place = viewHeight / 2 - LINES_ABOVE_MIDDLE * usual;
  const target = lineTop + lineHeight / 2 - place;
  // A line too tall for the place keeps its beginning in view.
  return Math.max(0, Math.min(target, lineTop));
}

/** The middle height of the lines, which gaps and wrapped lines do not move much. */
export function usualHeight(heights: number[]): number {
  const sorted = [...heights].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
