/** What the user picked for a song: which lyrics, and how far to shift their timing. */
export type Choice = { id?: number; offsetMs: number };

const KEY = "lyrics:choices";

function all(storage: Storage): Record<string, Choice> {
  try {
    return JSON.parse(storage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export const loadChoice = (key: string, storage: Storage): Choice =>
  all(storage)[key] ?? { offsetMs: 0 };

export function saveChoice(key: string, choice: Choice, storage: Storage): void {
  storage.setItem(KEY, JSON.stringify({ ...all(storage), [key]: choice }));
}
