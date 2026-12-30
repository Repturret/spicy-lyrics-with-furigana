/** What the app around this page does for it. */
export interface Bridge {
  state(): string;
  playPause(): void;
  next(): void;
  previous(): void;
  seekTo(ms: number): void;
  openAccessSettings(): void;
  copy(text: string): void;
  /** Whether the screen comes up over the lock screen. An older app cannot. */
  showWhenLocked?(on: boolean): void;
  /** Where the user lets the app come up by itself. An older app does not ask. */
  openOverlaySettings?(): void;
  /** Colours the system's bars around the page to match it. */
  setLightTheme?(light: boolean): void;
}

export type Track = {
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  uri: string | null;
};

export type State = {
  /** Whether the app may see what other apps play. */
  access: boolean;
  track: Track | null;
  positionMs: number;
  playing: boolean;
  /** Whether the phone is showing its lock screen. An older app does not say. */
  locked?: boolean;
  /** Whether the app may bring itself back over the lock screen. */
  overlay?: boolean;
};

export const bridge = (): Bridge => (window as unknown as { Android: Bridge }).Android;
