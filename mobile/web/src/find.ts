import { KANA_RE } from "../../../lyrics-furigana/src/engine/kana.ts";
import { type Line, parsePlain, parseSynced } from "./lrc.ts";
import { estimateWords, splitShare, withWords } from "./words.ts";

/** Lyrics from LRCLIB for the song that is playing. */

export type Candidate = {
  id: number;
  trackName: string;
  artistName: string;
  /** Seconds. */
  duration: number;
  instrumental: boolean;
  syncedLyrics: string | null;
  plainLyrics: string | null;
  hasWordSync?: boolean;
  /** The lyrics with their word timing, when there is any. */
  lyricsfile?: string | null;
};
export type Song = { title: string; artist: string; durationMs: number };

const SEARCH = "https://lrclib.net/api/search";
const TIMEOUT_MS = 15000;
// Further apart than this, it is likely another cut of the song, whose timing does not fit.
const SAME_LENGTH_SECONDS = 3;

const apart = (candidate: Candidate, durationMs: number): number =>
  durationMs > 0 ? Math.abs(candidate.duration - durationMs / 1000) : 0;

// 0: split into words throughout. 1: only here and there, or not said. 2: not word timed.
function wordRank(candidate: Candidate): number {
  if (!candidate.hasWordSync) return 2;
  if (!candidate.lyricsfile) return 1;
  const share = splitShare(candidate.lyricsfile);
  return share >= 0.6 ? 0 : share > 0 ? 1 : 2;
}

/** The usable results, best first. */
export function rank(candidates: Candidate[], durationMs: number): Candidate[] {
  const order = (c: Candidate): number[] => [
    c.syncedLyrics ? 0 : 1,
    apart(c, durationMs) <= SAME_LENGTH_SECONDS ? 0 : 1,
    // The original script, not a romanization of it.
    KANA_RE.test(c.syncedLyrics || c.plainLyrics) ? 0 : 1,
    wordRank(c),
    apart(c, durationMs),
  ];
  return candidates
    .filter((c) => !c.instrumental && (c.syncedLyrics || c.plainLyrics))
    .map((c) => ({ c, key: order(c) }))
    .sort((a, b) => {
      const at = a.key.findIndex((value, i) => value !== b.key[i]);
      return at < 0 ? 0 : a.key[at] - b.key[at];
    })
    .map(({ c }) => c);
}

/** A title without its version notes, which lyrics are seldom filed under. */
export function cleanTitle(title: string): string {
  let clean = title.replace(/\s+-\s+.*$/, "");
  const note = /\s*[(（[【][^()（）[\]【】]*[)）\]】]\s*$/;
  while (note.test(clean) && clean.replace(note, "")) clean = clean.replace(note, "");
  return clean.trim() || title;
}

export async function findLyrics(
  song: Song,
  get: typeof fetch = fetch
): Promise<{ candidates: Candidate[]; byTitleOnly: boolean }> {
  const search = async (query: Record<string, string>): Promise<Candidate[]> => {
    const response = await get(`${SEARCH}?${new URLSearchParams(query)}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`lrclib ${response.status}`);
    return rank(await response.json(), song.durationMs);
  };

  const title = cleanTitle(song.title);
  const found = await search({ track_name: title, artist_name: song.artist });
  if (found.length > 0 || song.durationMs <= 0) {
    return { candidates: found, byTitleOnly: false };
  }
  // The artist can be written another way there. By title alone, only the length tells songs apart.
  const loose = await search({ track_name: title });
  return {
    candidates: loose.filter((c) => apart(c, song.durationMs) <= SAME_LENGTH_SECONDS),
    byTitleOnly: true,
  };
}

export function linesOf(candidate: Candidate): Line[] {
  if (!candidate.syncedLyrics) return parsePlain(candidate.plainLyrics ?? "");
  const lines = parseSynced(candidate.syncedLyrics);
  const timed =
    candidate.hasWordSync && candidate.lyricsfile ? withWords(lines, candidate.lyricsfile) : lines;
  return estimateWords(timed);
}
