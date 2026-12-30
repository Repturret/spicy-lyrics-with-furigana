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

/** Where the current line sits, as a height in percent: 0 is the bottom of the lyrics, 100 the top. */
export const HEIGHT = { default: 60, min: 20, max: 80 };

export function heightFrom(stored: string | null): number {
  const value = stored === null ? NaN : Number(stored);
  if (!Number.isFinite(value)) return HEIGHT.default;
  return Math.min(HEIGHT.max, Math.max(HEIGHT.min, value));
}

/**
 * How far to scroll so the current line's first row of lyrics is at its height. `row` is how far
 * below the line's top the middle of that row is. Near the start of a song the place would be above
 * the top, so the lines stay where they are until the singing reaches it.
 */
export function scrollTarget(
  lineTop: number,
  row: number,
  viewHeight: number,
  height: number
): number {
  return Math.max(0, lineTop + row - (viewHeight * (100 - height)) / 100);
}

export function clock(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
