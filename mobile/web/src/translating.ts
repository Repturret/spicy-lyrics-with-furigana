import type { TranslationSettings } from "../../../lyrics-furigana/src/settings.ts";
import { translateSong } from "../../../lyrics-furigana/src/translate/pipeline.ts";
import { alreadyIn } from "../../../lyrics-furigana/src/translate/quality.ts";
import type { Line } from "./lrc.ts";
import { make } from "./view.ts";

/** A translation under each lyric line. */

// The name the reading code knows to leave out of a line's lyric text.
const ROW_CLASS = "SL_Translation";

/** Each line that needs translating, once; lines already in the target language are context. */
export function toTranslate(
  lines: string[],
  target: string
): { batch: string[]; context: string[] } {
  const spoken = [...new Set(lines.filter((line) => /[\p{L}\p{N}]/u.test(line)))];
  return {
    batch: spoken.filter((line) => !alreadyIn(line, target)),
    context: spoken.filter((line) => alreadyIn(line, target)),
  };
}

function setRow(element: HTMLElement, translation: string, language: string): void {
  let row = element.querySelector<HTMLElement>(`:scope > .${ROW_CLASS}`);
  if (!row) {
    row = make("div", ROW_CLASS);
    row.lang = language;
    element.append(row);
  }
  row.textContent = translation;
}

/** Fills in the rows as better translations arrive, until `stale` says the lyrics are gone. */
export async function translateLines(
  lines: Line[],
  elements: HTMLElement[],
  settings: TranslationSettings,
  stale: () => boolean,
  changed: () => void,
  failed: (error: unknown) => void
): Promise<void> {
  const { batch, context } = toTranslate(
    lines.map((line) => line.text),
    settings.target
  );
  if (batch.length === 0) return;
  await translateSong(
    batch,
    context,
    settings,
    (index, translation) => {
      if (stale()) return;
      lines.forEach((line, i) => {
        if (line.text === batch[index]) setRow(elements[i], translation, settings.target);
      });
      changed();
    },
    failed
  );
}
