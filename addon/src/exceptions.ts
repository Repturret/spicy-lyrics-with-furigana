import {
  type ExceptionStore,
  normalizeStore,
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
