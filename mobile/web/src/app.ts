import "./shim.ts";
import { getExceptions, onExceptionsChange } from "../../../lyrics-furigana/src/exceptions.ts";
import { llmConfig, loadSettings } from "../../../lyrics-furigana/src/settings.ts";
import { readingsForLines } from "../../../lyrics-furigana/src/translate/readings.ts";
import { spotOf } from "../../../lyrics-furigana/src/engine/exceptions.ts";
import { KANJI_RE } from "../../../lyrics-furigana/src/engine/kana.ts";
import type { ReadingPair } from "../../../lyrics-furigana/src/engine/pairs.ts";
import { romanizeLines } from "../../../lyrics-furigana/src/engine/romaji.ts";
import { asked } from "./asked.ts";
import { bridge, type State, type Track } from "./bridge.ts";
import { type Choice, loadChoice, saveChoice } from "./choice.ts";
import { nearest, songOf } from "./editing.ts";
import { openEditor, openList } from "./exceptions-screen.ts";
import { type Candidate, findLyrics, linesOf } from "./find.ts";
import { forgetSong, kanjiLines } from "./forget.ts";
import { currentIndex, scrollTarget } from "./follow.ts";
import type { Line, Word } from "./lrc.ts";
import { onLongPress } from "./longpress.ts";
import { pressable } from "./press.ts";
import { runsFor } from "./reading.ts";
import {
  applyTheme,
  furiganaOn,
  isCurrentApp,
  lineHeightSetting,
  overLockOn,
  setFurigana,
  setTranslation,
  settingsScreen,
} from "./settings-screen.ts";
import { closeSheet, closeTopSheet, openSheet } from "./sheet.ts";
import { timebar } from "./timebar.ts";
import { loadTokenizer } from "./tokenizer.ts";
import { translateLines } from "./translating.ts";
import {
  button,
  describe,
  firstRowCentre,
  isJapanese,
  make,
  renderLines,
  setReadings,
} from "./view.ts";
import { filled, partFilled } from "./words.ts";

const TICK_MS = 100;
// How long scrolling by hand holds off following the song.
const HOLD_MS = 4000;
// A line's translation begins to brighten this long before the line does.
const LEAD_MS = 250;
// The player reports nothing for a moment between songs and on coming back to the app.
const SILENCE_MS = 1000;
// Songs skipped over are not sent off to be translated.
const SETTLE_MS = 800;

const element = (id: string): HTMLElement => document.getElementById(id);
const lyrics = element("lyrics");
const message = element("message");
const playButton = element("play");
// Play and pause change at the press; the player is heard again once it has caught up.
const playAsked = asked();
const showPlaying = (playing: boolean) => playButton.classList.toggle("playing", playing);
const cover = element("cover") as HTMLImageElement;
let coverShown = 0;
const showTime = timebar(element("timebar"), (ms) => {
  heldUntil = 0;
  bridge().seekTo(ms);
});

let track: Track | null = null;
let songKey = "";
// Both count up, so an answer that arrives after the song or the lyrics changed is dropped.
let songs = 0;
let drawings = 0;
let candidates: Candidate[] = [];
let shownId: number | undefined;
let choice: Choice = { offsetMs: 0 };
let lines: Line[] = [];
let elements: HTMLElement[] = [];
let current = -1;
let followedAt = -1;
let heldUntil = 0;
let soon: HTMLElement | undefined;
let silentSince = 0;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
// Whether this drawing of the lyrics has been asked for its readings and translation yet: what is
// switched off is not fetched, and what was fetched is only hidden.
let reading = false;
let translating = false;
// Draws the readings again from what is known, once there is something to draw them with.
let redrawReadings: (() => void) | undefined;
// As the last tick found them.
let allowed = false;
let locked = false;

const choiceKey = (song: Track): string => song.uri ?? `${song.title}\n${song.artist}`;

function say(text: string, action?: { label: string; run: () => void }): void {
  message.replaceChildren(make("p", "", text));
  if (action) message.append(button(action.label, action.run, "wide"));
  message.hidden = false;
  lyrics.hidden = true;
}

function toast(text: string): void {
  const box = element("toast");
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (box.hidden = true), 6000);
}

const reason = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).slice(0, 140);

function clearLyrics(): void {
  drawings++;
  lines = [];
  elements = [];
  current = followedAt = -1;
  reading = translating = false;
  redrawReadings = undefined;
  lyrics.replaceChildren();
}

/** The art beside the title, asked for only when it changes. */
function showCover(stamp: number): void {
  if (stamp === coverShown) return;
  coverShown = stamp;
  const address = stamp ? (bridge().cover?.() ?? "") : "";
  if (address) cover.src = address;
  cover.hidden = !address;
}

function header(title: string, artist: string): void {
  element("title").textContent = title;
  element("artist").textContent = artist;
  element("source").textContent = "";
}

/** No song to show lyrics for; `text` says why. */
function rest(text: string, action?: { label: string; run: () => void }): void {
  if (songKey === text) return;
  songKey = text;
  songs++;
  track = null;
  candidates = [];
  clearLyrics();
  closeSheet("picker");
  header("", "");
  showCover(0);
  element("choose").hidden = true;
  say(text, action);
}

async function load(song: Track): Promise<void> {
  const mine = ++songs;
  track = song;
  candidates = [];
  clearLyrics();
  closeSheet("picker");
  header(song.title, song.artist);
  element("choose").hidden = false;
  say("가사를 찾는 중…");
  const retry = { label: "다시 시도", run: () => void load(song) };
  try {
    const found = await findLyrics(song);
    if (mine !== songs) return;
    candidates = found.candidates;
    choice = loadChoice(choiceKey(song), localStorage);
    const candidate = candidates.find((c) => c.id === choice.id) ?? candidates[0];
    if (!candidate) return say("이 곡의 가사를 찾지 못했습니다", retry);
    show(candidate);
    // Found without the artist matching, so say whose lyrics these are.
    if (found.byTitleOnly) {
      element("source").textContent =
        `제목으로 찾은 가사: ${candidate.artistName} - ${candidate.trackName}`;
    }
  } catch (error) {
    console.warn("lyrics search failed", error);
    if (mine === songs) say("가사를 받지 못했습니다. 인터넷 연결을 확인해 주세요", retry);
  }
}

function show(candidate: Candidate): void {
  clearLyrics();
  shownId = candidate.id;
  lines = linesOf(candidate);
  elements = renderLines(lyrics, lines, tap);
  message.hidden = true;
  lyrics.hidden = false;
  lyrics.scrollTop = 0;
  applySwitches();
}

/** Shows or hides readings and translations as the switches stand, fetching what is missing. */
function applySwitches(): void {
  const furigana = furiganaOn();
  const translation = loadSettings().enabled;
  element("furigana").setAttribute("aria-pressed", String(furigana));
  element("translation").setAttribute("aria-pressed", String(translation));
  lyrics.classList.toggle("no-furigana", !furigana);
  lyrics.classList.toggle("no-translation", !translation);
  // The lines change height, so the current one has to be placed again.
  followedAt = -1;
  if (lines.length === 0) return;
  if (furigana && !reading) void annotate();
  if (translation && !translating) void translate();
}

async function annotate(): Promise<void> {
  // Kanji alone could be Chinese: only a song with kana in it is read as Japanese.
  if (!isJapanese(lines)) return;
  reading = true;
  const mine = drawings;
  const kanji = kanjiLines(lines.map((line) => line.text));
  if (kanji.length === 0) return;
  try {
    const tokenizer = await loadTokenizer();
    if (mine !== drawings) return;
    // What has arrived so far; each source redraws the lines with everything known.
    let romaji = new Map<string, string>();
    const pairs = new Map<string, ReadingPair[]>();
    const draw = () => {
      const store = getExceptions();
      const song = songOf(track, store);
      lines.forEach((line, i) => {
        const { text } = line;
        if (!KANJI_RE.test(text)) return;
        const runs = runsFor(
          text, tokenizer, romaji.get(text), store, song.id, i, pairs.get(text)
        );
        setReadings(elements[i], runs);
      });
      // Readings change the height of the lines, so the current one has to be centred again.
      followedAt = -1;
    };
    redrawReadings = draw;
    draw();
    romaji = await romanizeLines(kanji);
    if (mine !== drawings) return;
    if (romaji.size > 0) draw();

    const settings = loadSettings();
    const config = llmConfig(settings);
    if (!settings.aiReadings || !config) return;
    await settle();
    if (mine !== drawings) return;
    try {
      const found = await readingsForLines(config, kanji);
      if (mine !== drawings) return;
      kanji.forEach((text, i) => pairs.set(text, found[i]));
      draw();
    } catch (error) {
      console.warn("AI readings failed", error);
      if (mine === drawings) toast(`AI 후리가나 실패: ${reason(error)}`);
    }
  } catch (error) {
    console.warn("readings unavailable", error);
  }
}

/** Waits out a quick run of song changes; the caller then checks that its song is still up. */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, SETTLE_MS));

async function translate(): Promise<void> {
  translating = true;
  const mine = drawings;
  await settle();
  if (mine !== drawings) return;
  const settings = loadSettings();
  // Switched off again while waiting: nothing is sent.
  if (!settings.enabled) {
    translating = false;
    return;
  }
  const stale = () => mine !== drawings;
  try {
    await translateLines(
      lines,
      elements,
      settings,
      stale,
      () => (followedAt = -1),
      (error) => !stale() && toast(`LLM 번역 실패: ${reason(error)}`)
    );
  } catch (error) {
    console.warn("translation failed", error);
  }
}

function tap(line: Line): void {
  if (line.start === undefined) return;
  heldUntil = 0;
  bridge().seekTo(Math.max(0, line.start - choice.offsetMs));
}

/** Fills the words of the line being sung as far as the song has got. */
function sing(positionMs: number): void {
  const line = lines[current];
  if (!line?.words) return;
  const words = elements[current].querySelectorAll<HTMLElement>(".word");
  filled(line.words, line.end, positionMs).forEach((share, i) => fillWord(words[i], line.words[i], share));
}

function fillWord(element: HTMLElement, word: Word, share: number): void {
  element.style.setProperty("--fill", String(share / 100));
  // A reading is painted by itself, so each one is told how far the sweep is through its characters.
  let from = 0;
  for (const node of element.childNodes) {
    const under = node.firstChild?.textContent ?? node.textContent;
    const rt = (node as Element).querySelector?.("rt");
    rt?.style.setProperty("--fill", String(partFilled(share, from, under.length, word.text.length) / 100));
    from += under.length;
  }
}

function highlight(positionMs: number, playing: boolean): void {
  const index = currentIndex(lines, positionMs);
  if (index !== current) {
    elements[current]?.classList.remove("now");
    elements[index]?.classList.add("now");
    current = index;
  }
  // The fill glides to each new value over one tick, so while playing it aims a tick ahead.
  sing(playing ? positionMs + TICK_MS : positionMs);
  const next = elements[currentIndex(lines, positionMs + LEAD_MS)];
  if (next !== soon) {
    soon?.classList.remove("soon");
    next?.classList.add("soon");
    soon = next;
  }
  if (current === followedAt || Date.now() < heldUntil) return;
  place(elements[current]);
  followedAt = current;
}

/** Scrolls the current line into its place; before the first line, to the top. */
function place(line: HTMLElement | undefined): void {
  const top = line
    ? scrollTarget(
        line.offsetTop,
        firstRowCentre(line),
        lyrics.clientHeight,
        lineHeightSetting()
      )
    : 0;
  lyrics.scrollTo({ top, behavior: "smooth" });
}

function tick(): void {
  const state: State = JSON.parse(bridge().state());
  showPlaying(playAsked.show(state.playing, Date.now()));
  allowed = state.access;
  locked = !!state.locked;
  // Over the lock screen there is the song to see and control, and nothing to change.
  document.body.classList.toggle("locked", locked);
  document.body.classList.toggle("overlay-allowed", !!state.overlay);
  showTime(state.positionMs, state.access ? (state.track?.durationMs ?? 0) : 0);
  if (!state.access) {
    return rest(
      "Spotify에서 재생 중인 곡을 알려면 알림 접근 권한이 필요합니다. 알림 내용은 읽지 않습니다. " +
        "스위치가 눌리지 않으면 한 번 눌러 본 다음, 설정 → 애플리케이션 → 후리가나 가사 → 오른쪽 위 ⋮ → " +
        "제한된 설정 허용",
      { label: "알림 접근 설정 열기", run: () => bridge().openAccessSettings() }
    );
  }
  const song = state.track;
  if (!song?.title) {
    silentSince ||= Date.now();
    if (Date.now() - silentSince >= SILENCE_MS) {
      rest(
        isCurrentApp()
          ? "Spotify에서 곡을 재생하거나, 아래 재생 버튼을 눌러 이어 들으세요"
          : "Spotify에서 곡을 재생해 주세요"
      );
    }
    return;
  }
  silentSince = 0;
  showCover(state.cover ?? 0);
  const key = `${song.title}\n${song.artist}\n${Math.round(song.durationMs / 1000)}`;
  if (key !== songKey) {
    songKey = key;
    void load(song);
  } else if (lines.length > 0) {
    // The URI can arrive after the rest of what is known about the song, and readings saved for
    // this song go by it.
    const known = track.uri;
    track = song;
    if (song.uri !== known) redrawReadings?.();
    highlight(state.positionMs + choice.offsetMs, state.playing);
  }
}

function shift(ms: number): void {
  choice = { ...choice, offsetMs: choice.offsetMs + ms };
  saveChoice(choiceKey(track), choice, localStorage);
  followedAt = -1;
  openPicker();
}

function openPicker(): void {
  const seconds = (choice.offsetMs / 1000).toFixed(1);
  const sync = make("div", "sync");
  sync.append(
    button("가사 늦추기", () => shift(-100)),
    make("span", "", `${choice.offsetMs > 0 ? "+" : ""}${seconds}초`),
    button("가사 당기기", () => shift(100))
  );
  const list = make("div", "results");
  for (const candidate of candidates) {
    const item = button(
      "",
      () => {
        choice = { ...choice, id: candidate.id };
        saveChoice(choiceKey(track), choice, localStorage);
        element("source").textContent = "";
        show(candidate);
        closeSheet("picker");
      },
      candidate.id === shownId ? "result chosen" : "result"
    );
    item.append(
      make("strong", "", `${candidate.artistName} - ${candidate.trackName}`),
      make("span", "", describe(candidate))
    );
    list.append(item);
  }
  if (candidates.length === 0) list.append(make("p", "", "찾은 가사가 없습니다"));

  const id = track.uri ?? "없음";
  const top = document.querySelector(".results")?.scrollTop ?? 0;
  openSheet("picker", [
    make("h2", "", "싱크"),
    sync,
    make("h2", "", "다른 가사 고르기"),
    list,
    button(`곡 ID: ${id} (눌러서 복사)`, () => bridge().copy(id), "id"),
    button("닫기", () => closeSheet("picker"), "wide"),
  ]);
  list.scrollTop = top;
}

function openSettings(): void {
  const redraw = () => {
    const shown = candidates.find((c) => c.id === shownId);
    // Lyrics that are on screen are drawn again under the new settings.
    if (shown && lines.length > 0) show(shown);
    else applySwitches();
  };
  // Forgotten, the song is drawn again, which asks for what is gone.
  const forget = () => {
    forgetSong(
      lines.map((line) => line.text),
      loadSettings()
    );
    redraw();
  };
  openSheet(
    "settings",
    settingsScreen(
      redraw,
      () => closeSheet("settings"),
      () => openList(playingSong()),
      lines.length > 0 ? forget : undefined
    )
  );
}

const playingSong = () => (track ? songOf(track, getExceptions()) : undefined);

/** A held press on a line corrects the reading nearest to it. */
function pressWord(target: Element, x: number, y: number): boolean {
  const line = target.closest<HTMLElement>(".line");
  if (!line || !track || locked || !furiganaOn()) return false;
  const words = [...line.querySelectorAll<HTMLElement>("ruby")];
  const boxes = words.map((word) => [
    word.querySelector("rt").getBoundingClientRect(),
    word.getBoundingClientRect(),
  ]);
  const word = words[nearest(boxes, x, y)];
  if (!word) return false;
  const at = elements.indexOf(line);
  openEditor({
    song: playingSong(),
    word: {
      surface: word.dataset.surface,
      reading: word.dataset.reading,
      spot: spotOf(lines[at].text, at, Number(word.dataset.start)),
    },
  });
  return true;
}

function flip(set: (on: boolean) => void, on: boolean): void {
  set(!on);
  applySwitches();
}

// The app's back key closes what is open before it leaves.
(window as unknown as { onBack: () => boolean }).onBack = () => closeTopSheet();

onLongPress(lyrics, pressWord);
onExceptionsChange(() => redrawReadings?.());

element("choose").addEventListener("click", () => track && openPicker());
element("settings").addEventListener("click", openSettings);
element("furigana").addEventListener("click", () => flip(setFurigana, furiganaOn()));
element("translation").addEventListener("click", () => flip(setTranslation, loadSettings().enabled));
element("previous").addEventListener("click", () => bridge().previous());
playButton.addEventListener("click", () => {
  if (allowed) {
    const playing = !playButton.classList.contains("playing");
    playAsked.ask(playing, Date.now());
    showPlaying(playing);
  }
  bridge().playPause();
  // Starting Spotify takes a moment, with nothing else to show for it.
  if (!track && allowed && isCurrentApp()) toast("Spotify를 재생하는 중…");
});
element("next").addEventListener("click", () => bridge().next());
for (const event of ["touchstart", "touchmove", "wheel"]) {
  lyrics.addEventListener(
    event,
    () => {
      heldUntil = Date.now() + HOLD_MS;
      // Forget the last line followed, so it is returned to even if the song has not moved on.
      followedAt = -1;
    },
    { passive: true }
  );
}

for (const id of ["previous", "play", "next"]) pressable(element(id));

applyTheme();
bridge().showWhenLocked?.(overLockOn());
applySwitches();
setInterval(tick, TICK_MS);
tick();
