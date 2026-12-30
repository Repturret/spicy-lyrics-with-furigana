import { joinPieces } from "../../src/utils/Lyrics/Furigana/ruby.ts";

/**
 * The whole song's lines, from where the lyrics extension keeps what it has fetched. Only the lines
 * near the playing one are on screen, and a translation reads better with all of them.
 */

export type SongLine = { text: string; romanized: string };

const CACHE_PREFIX = "SpicyLyrics_LyricsStore";

const clean = (text: unknown): string =>
  typeof text === "string" ? text.replace(/[\u200B-\u200D\uFEFF]/g, "") : "";

function fromSyllables(syllables: any[] = []): SongLine {
  const pieces = (pick: (syllable: any) => unknown) =>
    syllables.map((syllable, i) => ({
      text: clean(pick(syllable)),
      joined: i > 0 && !!syllables[i - 1].IsPartOfWord,
    }));
  return {
    text: joinPieces(pieces((s) => s.Text)).text.trim(),
    romanized: joinPieces(pieces((s) => s.TransliteratedText ?? s.Text)).text.trim(),
  };
}

const fromLine = (line: any): SongLine => ({
  text: clean(line.Text).trim(),
  romanized: clean(line.TransliteratedText ?? line.Text).trim(),
});

export function songLines(lyrics: any): SongLine[] {
  let lines: SongLine[] = [];
  if (lyrics?.Type === "Static") {
    lines = (lyrics.Lines ?? []).map(fromLine);
  } else if (lyrics?.Type === "Line") {
    lines = (lyrics.Content ?? []).filter((group: any) => group.Type === "Vocal").map(fromLine);
  } else if (lyrics?.Type === "Syllable") {
    lines = (lyrics.Content ?? [])
      .filter((group: any) => group.Type === "Vocal")
      .flatMap((group: any) => [
        fromSyllables(group.Lead?.Syllables),
        ...(group.Background ?? []).map((background: any) => fromSyllables(background?.Syllables)),
      ]);
  }
  return lines.filter((line) => line.text);
}

/** The song that is playing, as exceptions know it. */
export function playingSong(): { id: string; title: string } | undefined {
  const item = Spicetify.Player?.data?.item;
  if (!item?.uri) return undefined;
  const artist = (item as any).artists?.[0]?.name;
  return { id: item.uri, title: artist ? `${item.name} - ${artist}` : (item.name ?? item.uri) };
}

// Spacing differs between the lyrics data and the screen, so lines are matched without any.
export const keyOf = (text: string): string => text.replace(/[\s\u200B-\u200D\uFEFF]+/g, "");

export async function cachedSong(trackUri: string | undefined): Promise<SongLine[]> {
  const id = trackUri?.split(":")[2];
  if (!id) return [];
  try {
    // The store's name carries a generation suffix, so take the newest there is.
    const name = (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX)).sort().pop();
    if (!name) return [];
    const response = await (await caches.open(name)).match(`/${id}`);
    return response ? songLines((await response.json())?.Content) : [];
  } catch {
    return [];
  }
}
