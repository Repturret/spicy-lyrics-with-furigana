// A tap can be over before it is seen, so the mark stays a moment after the finger lifts.
const SHOWN_MS = 180;

/** Marks a button as `pressed` while a finger is on it, for long enough to be seen. */
export function pressable(button: HTMLElement): void {
  let since = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener("pointerdown", () => {
    clearTimeout(timer);
    since = Date.now();
    button.classList.add("pressed");
  });
  for (const end of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(end, () => {
      clearTimeout(timer);
      const left = Math.max(0, SHOWN_MS - (Date.now() - since));
      timer = setTimeout(() => button.classList.remove("pressed"), left);
    });
  }
}
