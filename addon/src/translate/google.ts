const MAX_QUERY_LENGTH = 5000;

const url = (target: string, text: string): string =>
  `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`;

async function translate(target: string, text: string): Promise<string> {
  const response = await fetch(url(target, text), { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`google ${response.status}`);
  const json = await response.json();
  return (json?.[0] ?? []).map((part: any) => part?.[0] ?? "").join("");
}

function chunk(lines: string[]): string[][] {
  const chunks: string[][] = [[]];
  let length = 0;
  for (const line of lines) {
    const added = encodeURIComponent(`${line}\n`).length;
    if (length + added > MAX_QUERY_LENGTH && chunks[chunks.length - 1].length > 0) {
      chunks.push([]);
      length = 0;
    }
    chunks[chunks.length - 1].push(line);
    length += added;
  }
  return chunks.filter((part) => part.length > 0);
}

/**
 * A translation per line, or null where there is none. Lines are sent together, one per row, so
 * each is read with its neighbours; a group that comes back with a different number of rows is
 * sent again line by line.
 */
export async function translateWithGoogle(
  lines: string[],
  target: string
): Promise<(string | null)[]> {
  const out: (string | null)[] = [];
  for (const part of chunk(lines)) {
    try {
      const rows = (await translate(target, part.join("\n"))).split("\n");
      if (rows.length === part.length) {
        out.push(...rows.map((row) => row.trim() || null));
        continue;
      }
      out.push(...(await Promise.all(part.map((line) => translate(target, line)))));
    } catch (error) {
      console.warn("[spicy-furigana] Google translation failed", error);
      out.push(...part.map(() => null));
    }
  }
  return out;
}
