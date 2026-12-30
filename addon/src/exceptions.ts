import {
  type ExceptionStore,
  normalizeStore,
  type ReadingException,
  withoutEntry,
} from "../../src/utils/Lyrics/Furigana/exceptions.ts";

/** Where the user's readings are kept. */

const KEY = "SpicyFurigana:exceptions";

let current: ExceptionStore | undefined;
const listeners: (() => void)[] = [];

export function onExceptionsChange(listener: () => void): void {
  listeners.push(listener);
}

export function getExceptions(): ExceptionStore {
  if (!current) {
    try {
      current = normalizeStore(JSON.parse(Spicetify.LocalStorage.get(KEY) ?? "null"));
    } catch {
      current = normalizeStore(null);
    }
  }
  return current;
}

export function updateExceptions(change: (store: ExceptionStore) => ExceptionStore): void {
  current = change(getExceptions());
  Spicetify.LocalStorage.set(KEY, JSON.stringify(current));
  listeners.forEach((listener) => listener());
}

// Deletions that can be taken back, newest last, until Spotify closes.
const deleted: { entry: ReadingException; index: number }[] = [];

export const lastDeleted = (): ReadingException | undefined => deleted[deleted.length - 1]?.entry;

export function deleteException(id: string): void {
  const index = getExceptions().reading.findIndex((entry) => entry.id === id);
  if (index < 0) return;
  deleted.push({ entry: getExceptions().reading[index], index });
  updateExceptions((store) => withoutEntry(store, id));
}

/**
 * Puts the last deleted reading back where it was. False when one saved since for the same word has
 * taken its place, which is then left alone.
 */
export function undoDelete(): boolean {
  const last = deleted.pop();
  if (!last || getExceptions().reading.some((entry) => entry.id === last.entry.id)) return false;
  updateExceptions((store) => {
    const reading = [...store.reading];
    reading.splice(last.index, 0, last.entry);
    return { ...store, reading };
  });
  return true;
}
