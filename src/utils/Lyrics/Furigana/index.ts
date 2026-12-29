import Global from "../../../components/Global/Global.ts";
import { $experiment, isExperimentEnabled } from "../../experiments.ts";
import Logger from "../../Logger.ts";
import * as KuromojiAnalyzer from "../KuromojiAnalyzer.ts";
import { LyricsObject, type LyricsType } from "../lyrics.ts";
import { KANA_RE, KANJI_RE } from "./kana.ts";
import { lineReadings, normalizeDigitsForTokenizer } from "./readings.ts";
import { romanizeLines } from "./romaji.ts";
import { type LineView, readLine, renderReadings } from "./ruby.ts";
import type { KanjiRun, Token } from "./types.ts";

/** Kana readings above the kanji of the Japanese lyrics on screen. */

const logger = new Logger("Furigana");

let shownType: LyricsType | undefined;
// Bumped by anything that replaces or clears the readings, so slower work in flight is dropped.
let generation = 0;

const lineElements = (type: LyricsType): HTMLElement[] =>
  LyricsObject.Types[type].Lines.filter((line: any) => !line.DotLine).map(
    (line) => line.HTMLElement
  );

const signature = (runs: KanjiRun[]): string =>
  runs.map((run) => `${run.start}-${run.end}:${run.reading}`).join(" ");

async function annotate(): Promise<void> {
  const current = ++generation;
  if (!shownType || !isExperimentEnabled("furigana")) return;

  const views = lineElements(shownType).map(readLine);
  // Kanji alone could be Chinese: a song is only read as Japanese when kana appears somewhere in it.
  if (!views.some((view) => KANA_RE.test(view.text))) return;
  const lines = views.filter((view) => KANJI_RE.test(view.text));
  if (lines.length === 0) return;

  try {
    await KuromojiAnalyzer.init();
  } catch (error) {
    logger.warn("Dictionary unavailable", error);
  }
  if (current !== generation) return;

  const tokens: Token[][] = await Promise.all(
    lines.map((view) => KuromojiAnalyzer.parse(normalizeDigitsForTokenizer(view.text)))
  );
  if (current !== generation) return;

  const shown = new Map<LineView, string>();
  const apply = (view: LineView, runs: KanjiRun[]) => {
    const next = signature(runs);
    if (shown.get(view) === next) return;
    shown.set(view, next);
    renderReadings(view, runs);
  };
  lines.forEach((view, i) => apply(view, lineReadings(view.text, tokens[i])));

  const romanized = await romanizeLines(lines.map((view) => view.text));
  if (current !== generation) return;
  lines.forEach((view, i) => {
    const romaji = romanized.get(view.text);
    if (romaji) apply(view, lineReadings(view.text, tokens[i], romaji));
  });
}

function clear(): void {
  generation++;
  if (!shownType) return;
  for (const line of lineElements(shownType)) renderReadings(readLine(line), []);
}

export function InitFurigana(): void {
  Global.Event.listen("lyrics:apply", ({ Type }: { Type: string }) => {
    shownType = Type in LyricsObject.Types ? (Type as LyricsType) : undefined;
    annotate().catch((error) => logger.warn("Could not add readings", error));
  });
  Global.Event.listen("lyrics:not-apply", () => {
    generation++;
    shownType = undefined;
  });
  $experiment("furigana").listen((enabled) => {
    if (enabled) annotate().catch((error) => logger.warn("Could not add readings", error));
    else clear();
  });
}
