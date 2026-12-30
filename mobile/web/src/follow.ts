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
