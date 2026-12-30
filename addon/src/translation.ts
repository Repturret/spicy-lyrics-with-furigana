import { t } from "./i18n.ts";
import { readLine } from "../../src/utils/Lyrics/Furigana/ruby.ts";
import { rescan, SONG } from "./lines.ts";
import { loadSettings } from "./settings.ts";
import { cachedSong, keyOf } from "./song.ts";
import { SOON_CLASS } from "./timing.ts";
import { translateSong } from "./translate/pipeline.ts";
import { alreadyIn } from "./translate/quality.ts";

/** A translation row under each lyric line. */

const ROW_CLASS = "SL_Translation";
// Lines mount a few at a time; wait for them before asking.
const DELAY_MS = 400;

export const TRANSLATION_CSS = `
#SpicyLyricsPage .LyricsContainer .LyricsContent .line .${ROW_CLASS} {
  flex: 0 0 100%;
  min-width: 0;
  /* A click here is a click on the line, which seeks to it. */
  pointer-events: none;
  font-size: 0.55em;
  line-height: 1.3;
  letter-spacing: 0;
  margin: 0.15em 0 0.3em;
  /* Dim until its line: fading out as the song moves on. */
  opacity: 0.35;
  transition: opacity 0.6s ease;
  direction: ltr;
  text-align: start;
  word-break: keep-all;
  overflow-wrap: anywhere;
  -webkit-text-fill-color: transparent;
  background-image: none;
  text-shadow: 0 0 var(--BlurAmount, 0) #fff;
}
#SpicyLyricsPage .LyricsContainer .LyricsContent .line .${ROW_CLASS}.${SOON_CLASS},
#SpicyLyricsPage .LyricsContainer .LyricsContent .line:is(.Active, .static) .${ROW_CLASS} {
  opacity: 0.85;
  transition: opacity 0.5s ease-in-out;
}
/* A background vocal is small and short-lived: it needs to be easier to read. */
#SpicyLyricsPage .LyricsContainer .LyricsContent .line.bg-line .${ROW_CLASS} {
  opacity: 0.75;
}
#SpicyLyricsPage .LyricsContainer .LyricsContent .line.bg-line.Active .${ROW_CLASS} {
  opacity: 0.95;
}
#SpicyLyricsPage .LyricsContainer .LyricsContent .line:is(.OppositeAligned, .rtl) .${ROW_CLASS} {
  text-align: right;
}
/* Romanization that is switched off stays in its line, see-through and overflowing below it. The
   line fills every glyph inside its box, and a translation row makes the box reach that far, so the
   hidden row has to be taken out of painting altogether. */
#SpicyLyricsPage.SpicyRenderer:not(.RomanizedRowsShown) .LyricsContainer .LyricsContent .line .RomanizedRow.RomanizedRow {
  visibility: hidden;
  transition:
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.12s ease-out,
    visibility 0s linear 0.12s;
}
`;

/** One rendering of one song. */
type Session = {
  /** Line text by key, for every line asked about. */
  texts: Map<string, string>;
  translations: Map<string, string>;
  /** A line shown romanized is the same line as its original. */
  aliases: Map<string, string>;
  queue: Set<string>;
  loaded: boolean;
  failed: boolean;
  timer?: ReturnType<typeof setTimeout>;
  work: Promise<void>;
};

let settings = loadSettings();
let sessions = new WeakMap<Element, Session>();
let lines = new Map<HTMLElement, { session: Session; key: string }>();

function render(line: HTMLElement, translation: string | undefined): void {
  let row = line.querySelector<HTMLElement>(`:scope > .${ROW_CLASS}`);
  if (!translation) {
    row?.remove();
    return;
  }
  if (!row) {
    row = line.ownerDocument.createElement("div");
    row.className = ROW_CLASS;
    line.append(row);
  }
  if (row.textContent !== translation) row.textContent = translation;
}

const translationFor = (session: Session, key: string) =>
  session.translations.get(session.aliases.get(key) ?? key);

/** Swaps what has been seen for the whole song, when the stored song is the one on screen. */
async function loadSong(session: Session): Promise<void> {
  session.loaded = true;
  const song = await cachedSong(Spicetify.Player?.data?.item?.uri);
  const onScreen = song.some(
    (line) => session.texts.has(keyOf(line.text)) || session.texts.has(keyOf(line.romanized))
  );
  if (!onScreen) return;
  for (const line of song) {
    const key = keyOf(line.text);
    const romanized = keyOf(line.romanized);
    if (romanized !== key) {
      session.aliases.set(romanized, key);
      session.texts.delete(romanized);
      session.queue.delete(romanized);
    }
    session.texts.set(key, line.text);
    session.queue.add(key);
  }
}

async function flush(session: Session): Promise<void> {
  if (!session.loaded) await loadSong(session);
  // Lines already in the target language are not asked about; they stay as context for the others.
  const keys = [...session.queue].filter(
    (key) => !alreadyIn(session.texts.get(key), settings.target)
  );
  session.queue.clear();
  if (keys.length === 0) return;

  const batch = keys.map((key) => session.texts.get(key));
  const context = [...session.texts.entries()]
    .filter(([key]) => !keys.includes(key))
    .map(([, text]) => text);

  await translateSong(
    batch,
    context,
    settings,
    (index, translation) => {
      session.translations.set(keys[index], translation);
      for (const [line, shown] of lines) {
        if (shown.session === session) render(line, translationFor(session, shown.key));
      }
    },
    (error) => {
      console.warn("[spicy-furigana] translation failed", error);
      if (session.failed) return;
      session.failed = true;
      const reason = error instanceof Error ? error.message : String(error);
      Spicetify.showNotification(t("error.llm", { reason: reason.slice(0, 140) }), true);
    }
  );
}

export function processTranslation(line: HTMLElement): void {
  if (!settings.enabled) return;
  const container = line.closest(SONG);
  if (!container) return;
  const text = readLine(line).text.trim();
  const key = keyOf(text);
  if (!/[\p{L}\p{N}]/u.test(key)) return;

  let session = sessions.get(container);
  if (!session) {
    // Lines of an earlier song are gone for good.
    for (const line of lines.keys()) {
      if (!line.closest(SONG)?.isConnected) lines.delete(line);
    }
    session = {
      texts: new Map(),
      translations: new Map(),
      aliases: new Map(),
      queue: new Set(),
      loaded: false,
      failed: false,
      work: Promise.resolve(),
    };
    sessions.set(container, session);
  }
  lines.set(line, { session, key });
  render(line, translationFor(session, key));

  const known = session.aliases.get(key) ?? key;
  if (session.texts.has(known)) return;
  session.texts.set(known, text);
  session.queue.add(known);
  clearTimeout(session.timer);
  session.timer = setTimeout(() => {
    const current = session;
    current.work = current.work.then(() => flush(current)).catch((error) => console.warn(error));
  }, DELAY_MS);
}

/** Takes down every translation and starts over with the settings as they are now. */
export function reloadTranslations(): void {
  settings = loadSettings();
  for (const [line, { session }] of lines) {
    clearTimeout(session.timer);
    render(line, undefined);
  }
  lines = new Map();
  sessions = new WeakMap();
  rescan();
}
