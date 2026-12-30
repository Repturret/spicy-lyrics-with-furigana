import { make } from "./view.ts";

/** Screens laid over the lyrics, one on another: closing one returns to what was under it. */

export type SheetKind = "picker" | "settings" | "exceptions" | "editor";

const layers: HTMLElement[] = [];

/** Opens a screen on top, or redraws the top one when it is already of this kind. */
export function openSheet(kind: SheetKind, content: HTMLElement[]): void {
  let layer = layers[layers.length - 1];
  if (layer?.dataset.kind !== kind) {
    layer = make("div", "sheet");
    layer.dataset.kind = kind;
    document.body.append(layer);
    layers.push(layer);
  }
  layer.replaceChildren(...content);
}

export function closeSheet(kind: SheetKind): void {
  const at = layers.findIndex((layer) => layer.dataset.kind === kind);
  if (at >= 0) layers.splice(at, 1)[0].remove();
}

/** Closes the screen on top. False when there is none. */
export function closeTopSheet(): boolean {
  const layer = layers.pop();
  layer?.remove();
  return !!layer;
}
