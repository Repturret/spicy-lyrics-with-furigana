/** What the app around this page does for it. */
export interface Bridge {
  state(): string;
  playPause(): void;
  next(): void;
  previous(): void;
  seekTo(ms: number): void;
  openAccessSettings(): void;
  copy(text: string): void;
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
};

export const bridge = (): Bridge => (window as unknown as { Android: Bridge }).Android;
