/** A piece of a line and when it is sung, in milliseconds. */
export type Word = { text: string; at: number };

/**
 * One lyric line; `start` is in milliseconds, and absent in untimed lyrics. A line that fills as it
 * is sung also has its words, whose texts make up the line's, and when the last of them ends.
 * `estimated` marks words that were not timed by the lyrics themselves.
 */
export type Line = {
  start: number | undefined;
  text: string;
  words?: Word[];
  end?: number;
  estimated?: boolean;
};

const STAMPS = /^(?:\s*\[\d+:\d+(?:\.\d+)?\])+/;

/** Timed lines in time order. A stamp with no words is a gap in the singing and is kept. */
export function parseSynced(lrc: string): Line[] {
  const lines: Line[] = [];
  for (const raw of lrc.split("\n")) {
    const stamps = raw.match(STAMPS)?.[0];
    if (!stamps) continue;
    const text = raw.slice(stamps.length).trim();
    for (const [, minutes, seconds] of stamps.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) {
      lines.push({ start: Math.round((Number(minutes) * 60 + Number(seconds)) * 1000), text });
    }
  }
  return lines.sort((a, b) => a.start - b.start);
}

export const parsePlain = (text: string): Line[] =>
  text
    .trim()
    .split("\n")
    .map((line) => ({ start: undefined, text: line.trim() }));
