/** A finger held still, told apart from a tap and from the start of a scroll. */

const HOLD_MS = 450;
// A finger is never quite still.
const SLOP_PX = 10;
const LIFT_MS = 200;

/**
 * What the press opens lies under the finger, so it takes no touches until the finger has lifted and
 * the click that lifting may make has gone by.
 */
function shieldUntilLifted(): void {
  const events = ["touchend", "touchcancel", "mouseup", "touchstart", "mousedown"];
  const lifted = () => {
    for (const type of events) removeEventListener(type, lifted, true);
    setTimeout(() => document.body.classList.remove("holding"), LIFT_MS);
  };
  document.body.classList.add("holding");
  for (const type of events) addEventListener(type, lifted, true);
}

/**
 * Calls `pressed` with where the press began. When it answers true the press is used up, and the
 * click that may follow it reaches nothing.
 */
export function onLongPress(
  root: HTMLElement,
  pressed: (target: Element, x: number, y: number) => boolean
): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start: { target: Element; x: number; y: number } | undefined;
  let used = false;

  const cancel = () => {
    clearTimeout(timer);
    start = undefined;
  };
  const fire = () => {
    if (!start) return;
    const { target, x, y } = start;
    cancel();
    used = pressed(target, x, y);
    if (used) shieldUntilLifted();
  };

  root.addEventListener("pointerdown", (event) => {
    cancel();
    used = false;
    start = { target: event.target as Element, x: event.clientX, y: event.clientY };
    timer = setTimeout(fire, HOLD_MS);
  });
  root.addEventListener("pointermove", (event) => {
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP_PX) cancel();
  });
  for (const type of ["pointerup", "pointercancel", "scroll"]) root.addEventListener(type, cancel);
  // The system's own long press, which may come first.
  root.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    fire();
  });
  root.addEventListener(
    "click",
    (event) => {
      if (!used) return;
      used = false;
      event.preventDefault();
      event.stopPropagation();
    },
    true
  );
}
