import { clock } from "./follow.ts";

/** The song's progress, which can be dragged to move through it. */

// The player takes a moment to report where it was sent; until then the bar stays there.
const SETTLE_MS = 700;

export function timebar(
  root: HTMLElement,
  seek: (ms: number) => void
): (positionMs: number, durationMs: number) => void {
  const [elapsed, total] = [...root.querySelectorAll("span")];
  const range = root.querySelector("input");
  let dragging = false;
  let holdUntil = 0;

  const draw = () => {
    const max = Number(range.max);
    range.style.setProperty("--done", `${max > 0 ? (Number(range.value) / max) * 100 : 0}%`);
    elapsed.textContent = clock(Number(range.value));
  };
  range.addEventListener("input", () => {
    dragging = true;
    draw();
  });
  range.addEventListener("change", () => {
    dragging = false;
    holdUntil = Date.now() + SETTLE_MS;
    seek(Number(range.value));
  });

  return (positionMs, durationMs) => {
    // A player that does not say how long the song is has nothing to show progress through.
    root.hidden = durationMs <= 0;
    if (dragging || Date.now() < holdUntil) return;
    range.max = String(durationMs);
    range.value = String(positionMs);
    total.textContent = clock(durationMs);
    draw();
  };
}
