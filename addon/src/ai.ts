import { t } from "./i18n.ts";
import { KANJI_RE } from "../../src/utils/Lyrics/Furigana/kana.ts";
import type { ReadingPair } from "../../src/utils/Lyrics/Furigana/pairs.ts";
import { llmConfig, loadSettings } from "./settings.ts";
import { cachedSong, keyOf } from "./song.ts";
import { readingsForLines } from "./translate/readings.ts";

/** The model's readings for the lines on screen, asked for a song at a time. */

// Lines mount a few at a time; wait for them before asking.
const DELAY_MS = 500;

let readings = new Map<string, ReadingPair[]>();
let asked = new Set<string>();
let queue = new Map<string, string>();
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
let notified = false;
let onArrive: () => void = () => {};

export function onReadings(listener: () => void): void {
  onArrive = listener;
}

export function readingsFor(text: string): ReadingPair[] | undefined {
  return readings.get(keyOf(text));
}

export function requestReadings(text: string): void {
  const settings = loadSettings();
  if (!settings.aiReadings || !llmConfig(settings)) return;
  const key = keyOf(text);
  if (asked.has(key)) return;
  asked.add(key);
  queue.set(key, text);
  clearTimeout(timer);
  timer = setTimeout(flush, DELAY_MS);
}

async function flush(): Promise<void> {
  const batch = queue;
  queue = new Map();
  const started = generation;

  // With the whole song at hand, ask for all of it at once.
  const song = await cachedSong(Spicetify.Player?.data?.item?.uri);
  if (song.some((line) => batch.has(keyOf(line.text)))) {
    for (const { text } of song) {
      const key = keyOf(text);
      if (!KANJI_RE.test(text) || asked.has(key)) continue;
      asked.add(key);
      batch.set(key, text);
    }
  }

  const config = llmConfig(loadSettings());
  if (!config || batch.size === 0 || started !== generation) return;
  try {
    const pairs = await readingsForLines(config, [...batch.values()]);
    if (started !== generation) return;
    [...batch.keys()].forEach((key, i) => readings.set(key, pairs[i]));
    onArrive();
  } catch (error) {
    // The lines stay marked as asked, so a failing request is not repeated for every line.
    console.warn("[spicy-furigana] AI readings failed", error);
    if (notified) return;
    notified = true;
    const reason = error instanceof Error ? error.message : String(error);
    Spicetify.showNotification(t("error.aiReadings", { reason: reason.slice(0, 140) }), true);
  }
}

export function resetReadings(): void {
  generation++;
  notified = false;
  clearTimeout(timer);
  readings = new Map();
  asked = new Set();
  queue = new Map();
}
