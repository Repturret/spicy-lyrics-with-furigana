/**
 * A romanization of whole lines from Google Translate. It reads a line in context, which the
 * dictionary does not: it is only ever used to cross-check the dictionary's readings, so every
 * failure here just leaves the lines to the dictionary.
 */

const SEPARATOR = "\n\n;\n\n";
const MAX_QUERY_LENGTH = 6000;
const TIMEOUT_MS = 6000;

const cache = new Map<string, string>();

const url = (text: string): string =>
  `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=ja-Latn&dt=t&dt=rm&q=${encodeURIComponent(text)}`;

function chunk(lines: string[]): string[][] {
  const chunks: string[][] = [[]];
  let length = 0;
  for (const line of lines) {
    const added = encodeURIComponent(SEPARATOR + line).length;
    if (length + added > MAX_QUERY_LENGTH && chunks[chunks.length - 1].length > 0) {
      chunks.push([]);
      length = 0;
    }
    chunks[chunks.length - 1].push(line);
    length += added;
  }
  return chunks.filter((part) => part.length > 0);
}

/** One romanization per line, or nothing when the answer cannot be matched back to the lines. */
export function splitRomanized(data: any, count: number): string[] {
  let romanized = "";
  for (const part of data?.[0] ?? []) {
    romanized += part?.[3] || part?.[2] || "";
  }
  for (const separator of [SEPARATOR, ";", "\n"]) {
    const lines = romanized
      .split(separator)
      .map((line) => line.trim())
      // A separator left on a line of its own is not a lyric line.
      .filter((line) => /[\p{L}\p{N}]/u.test(line));
    if (lines.length === count) return lines;
  }
  return [];
}

export async function romanizeLines(lines: string[]): Promise<Map<string, string>> {
  const missing = [...new Set(lines)].filter((line) => !cache.has(line));
  for (const part of chunk(missing)) {
    try {
      const response = await fetch(url(part.join(SEPARATOR)), {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) break;
      splitRomanized(await response.json(), part.length).forEach((romaji, i) => {
        cache.set(part[i], romaji);
      });
    } catch {
      break;
    }
  }
  return new Map(lines.flatMap((line) => (cache.has(line) ? [[line, cache.get(line)]] : [])));
}
