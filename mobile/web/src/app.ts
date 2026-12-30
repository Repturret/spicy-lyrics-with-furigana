import { KANJI_RE } from "../../../src/utils/Lyrics/Furigana/kana.ts";
import { romanizeLines } from "../../../src/utils/Lyrics/Furigana/romaji.ts";
import { bridge, type State, type Track } from "./bridge.ts";
import { type Choice, loadChoice, saveChoice } from "./choice.ts";
import { type Candidate, findLyrics, linesOf } from "./find.ts";
import { currentIndex } from "./follow.ts";
import type { Line } from "./lrc.ts";
import { loadExceptions, runsFor } from "./reading.ts";
import { loadTokenizer } from "./tokenizer.ts";
import { button, describe, isJapanese, make, renderLines, setReadings } from "./view.ts";

const TICK_MS = 100;
// How long scrolling by hand holds off following the song.
const HOLD_MS = 4000;

const element = (id: string): HTMLElement => document.getElementById(id);
const lyrics = element("lyrics");
const message = element("message");
const sheet = element("sheet");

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

const choiceKey = (song: Track): string => song.uri ?? `${song.title}\n${song.artist}`;

function say(text: string, action?: { label: string; run: () => void }): void {
  message.replaceChildren(make("p", "", text));
  if (action) message.append(button(action.label, action.run, "wide"));
  message.hidden = false;
  lyrics.hidden = true;
}

function clearLyrics(): void {
  drawings++;
  lines = [];
  elements = [];
  current = followedAt = -1;
  lyrics.replaceChildren();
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
  closeSheet();
  header("", "");
  element("choose").hidden = true;
  say(text, action);
}

async function load(song: Track): Promise<void> {
  const mine = ++songs;
  track = song;
  candidates = [];
  clearLyrics();
  closeSheet();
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
  void annotate();
}

async function annotate(): Promise<void> {
  // Kanji alone could be Chinese: only a song with kana in it is read as Japanese.
  if (!isJapanese(lines)) return;
  const mine = drawings;
  const song = track;
  try {
    const tokenizer = await loadTokenizer();
    if (mine !== drawings) return;
    const store = loadExceptions(localStorage);
    const draw = (romaji: Map<string, string>) => {
      lines.forEach((line, i) => {
        if (!KANJI_RE.test(line.text)) return;
        const runs = runsFor(line.text, tokenizer, romaji.get(line.text), store, song.uri, i);
        setReadings(elements[i], runs);
      });
      // Readings change the height of the lines, so the current one has to be centred again.
      followedAt = -1;
    };
    draw(new Map());
    const romaji = await romanizeLines(
      lines.map((line) => line.text).filter((text) => KANJI_RE.test(text))
    );
    if (mine === drawings && romaji.size > 0) draw(romaji);
  } catch (error) {
    console.warn("readings unavailable", error);
  }
}

function tap(line: Line): void {
  if (line.start === undefined) return;
  heldUntil = 0;
  bridge().seekTo(Math.max(0, line.start - choice.offsetMs));
}

function highlight(positionMs: number): void {
  const index = currentIndex(lines, positionMs);
  if (index !== current) {
    elements[current]?.classList.remove("now");
    elements[index]?.classList.add("now");
    current = index;
  }
  if (current === followedAt || Date.now() < heldUntil) return;
  elements[current]?.scrollIntoView({ block: "center", behavior: "smooth" });
  followedAt = current;
}

function tick(): void {
  const state: State = JSON.parse(bridge().state());
  element("play").classList.toggle("playing", state.playing);
  if (!state.access) {
    return rest(
      "Spotify에서 재생 중인 곡을 알려면 알림 접근 권한이 필요합니다. 알림 내용은 읽지 않습니다. " +
        "스위치가 눌리지 않으면 한 번 눌러 본 다음, 설정 → 애플리케이션 → 후리가나 가사 → 오른쪽 위 ⋮ → " +
        "제한된 설정 허용",
      { label: "알림 접근 설정 열기", run: () => bridge().openAccessSettings() }
    );
  }
  const song = state.track;
  if (!song?.title) return rest("Spotify에서 곡을 재생해 주세요");
  const key = `${song.title}\n${song.artist}\n${Math.round(song.durationMs / 1000)}`;
  if (key !== songKey) {
    songKey = key;
    void load(song);
  } else if (lines.length > 0) {
    // The URI can arrive after the rest of what is known about the song.
    track = song;
    highlight(state.positionMs + choice.offsetMs);
  }
}

function shift(ms: number): void {
  choice = { ...choice, offsetMs: choice.offsetMs + ms };
  saveChoice(choiceKey(track), choice, localStorage);
  followedAt = -1;
  openSheet();
}

function openSheet(): void {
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
        closeSheet();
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
  const top = sheet.querySelector(".results")?.scrollTop ?? 0;
  sheet.replaceChildren(
    make("h2", "", "싱크"),
    sync,
    make("h2", "", "다른 가사 고르기"),
    list,
    button(`곡 ID: ${id} (눌러서 복사)`, () => bridge().copy(id), "id"),
    button("닫기", closeSheet, "wide")
  );
  sheet.hidden = false;
  list.scrollTop = top;
}

function closeSheet(): boolean {
  if (sheet.hidden) return false;
  sheet.hidden = true;
  sheet.replaceChildren();
  return true;
}

// The app's back key closes what is open before it leaves.
(window as unknown as { onBack: () => boolean }).onBack = closeSheet;

element("choose").addEventListener("click", () => track && openSheet());
element("previous").addEventListener("click", () => bridge().previous());
element("play").addEventListener("click", () => bridge().playPause());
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

setInterval(tick, TICK_MS);
tick();
