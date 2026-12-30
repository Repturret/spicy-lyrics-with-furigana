/**
 * What a control shows after a press: what was asked for, at once, then what the player says once it
 * has caught up, or has had long enough to.
 */
export function asked(settleMs = 600, giveUpMs = 3000) {
  let wanted: boolean | undefined;
  let since = 0;
  return {
    ask(value: boolean, now: number): void {
      wanted = value;
      since = now;
    },
    show(actual: boolean, now: number): boolean {
      // Agreement right after a press can be the answer to the press before it.
      const waited = now - since;
      if (wanted === undefined || waited >= giveUpMs || (actual === wanted && waited >= settleMs)) {
        wanted = undefined;
        return actual;
      }
      return wanted;
    },
  };
}
