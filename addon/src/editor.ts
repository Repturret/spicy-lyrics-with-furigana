import {
  buildReadingEntry,
  mergeStores,
  parseExport,
  type ReadingException,
  sameSpot,
  type Song,
  type Spot,
  spotOf,
  withEntry,
  withEntryEnabled,
  withoutEntry,
} from "../../src/utils/Lyrics/Furigana/exceptions.ts";
import { getExceptions, updateExceptions } from "./exceptions.ts";
import { readLine } from "../../src/utils/Lyrics/Furigana/ruby.ts";
import { positionOfLine, songOfLine } from "./furigana.ts";
import { playingSong } from "./song.ts";

/**
 * Correcting readings: right-click one in the lyrics, or manage the list from the profile menu.
 * The dialogs are the add-on's own, placed in whichever window asked, so they show over fullscreen
 * and in popup lyrics.
 */

const INPUT =
  "box-sizing:border-box;padding:8px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:#242424;color:#fff;font:inherit;min-width:0";
const HINT =
  "문맥은 선택입니다. 문맥을 被告人前, 대상을 前로 하면 被告人 뒤의 前에만 적용됩니다. 비우면 대상이 홀로 쓰인 모든 곳에 적용됩니다.";

type Attributes = { [key: string]: string };

function make<K extends keyof HTMLElementTagNameMap>(
  document: Document,
  tag: K,
  style = "",
  text = "",
  attributes: Attributes = {}
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.style.cssText = style;
  element.textContent = text;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function button(document: Document, text: string, primary = false): HTMLButtonElement {
  return make(
    document,
    "button",
    `padding:8px 16px;border-radius:20px;border:0;cursor:pointer;font:inherit;white-space:nowrap;background:${primary ? "#1ed760;color:#000" : "rgba(255,255,255,.12);color:#fff"}`,
    text,
    { type: "button" }
  );
}

function input(document: Document, placeholder: string, value = ""): HTMLInputElement {
  const element = make(document, "input", INPUT, "", { type: "text", placeholder });
  element.value = value;
  element.spellcheck = false;
  element.autocomplete = "off";
  return element;
}

function openDialog(document: Document, title: string, width: number) {
  document.querySelector(".SL_Dialog")?.remove();
  const backdrop = make(
    document,
    "div",
    "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);padding:16px;box-sizing:border-box",
    "",
    { class: "SL_Dialog" }
  );
  const panel = make(
    document,
    "div",
    `width:${width}px;max-width:100%;max-height:100%;overflow:auto;display:flex;flex-direction:column;gap:14px;padding:22px;box-sizing:border-box;border-radius:12px;background:#181818;color:#fff;font:14px/1.5 var(--font-family, sans-serif);text-align:left`,
    "",
    { role: "dialog", "aria-modal": "true", "aria-label": title }
  );
  panel.append(make(document, "h2", "margin:0;font-size:18px", title));
  backdrop.append(panel);
  const close = () => backdrop.remove();
  backdrop.addEventListener("mousedown", (event) => {
    if (event.target === backdrop) close();
  });
  // Keys typed here are not the player's shortcuts.
  backdrop.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Escape") close();
  });
  backdrop.addEventListener("keyup", (event) => event.stopPropagation());
  document.body.append(backdrop);
  return { panel, close };
}

function row(document: Document, ...children: HTMLElement[]): HTMLElement {
  const element = make(document, "div", "display:flex;gap:8px;flex-wrap:wrap;align-items:center");
  element.append(...children);
  return element;
}

const same = (entry: ReadingException, surface: string, songId?: string) =>
  entry.match === surface &&
  entry.start === 0 &&
  entry.end === surface.length &&
  entry.songId === songId &&
  !entry.spot;

function checkbox(document: Document, text: string, style = "") {
  const box = make(document, "input", "width:16px;height:16px;margin:0", "", { type: "checkbox" });
  const caption = make(document, "span", "", text);
  const label = make(
    document,
    "label",
    `display:flex;gap:8px;align-items:center;cursor:pointer;${style}`
  );
  label.append(box, caption);
  return { label, box, caption };
}

const songText = (song: Song | undefined) =>
  song ? `이 곡 한정 (${song.title})` : "이 곡 한정 (재생 중인 곡 없음)";

/**
 * The "this song only" box with the "this part only" one under it. A part is in a song, so ticking
 * it ticks the song too, and unticking the song unticks it.
 */
function scopeOptions(document: Document, onChange: () => void = () => {}) {
  const song = checkbox(document, "");
  const part = checkbox(document, "", "margin-left:24px");
  song.box.addEventListener("change", () => {
    if (!song.box.checked) part.box.checked = false;
    onChange();
  });
  part.box.addEventListener("change", () => {
    if (part.box.checked) song.box.checked = true;
    onChange();
  });
  const set = (of: {
    song: Song | undefined;
    hasSpot: boolean;
    onlySong: boolean;
    onlyPart: boolean;
  }) => {
    song.caption.textContent = songText(of.song);
    song.box.disabled = !of.song;
    song.box.checked = of.onlySong && !!of.song;
    part.caption.textContent = of.hasSpot
      ? "이 부분 한정 (이 줄의 이 자리만)"
      : "이 부분 한정 (가사에서 오른쪽 클릭해 지정)";
    part.box.disabled = !of.hasSpot;
    part.label.style.opacity = of.hasSpot ? "1" : "0.5";
    part.box.checked = of.onlyPart && of.hasSpot;
    onChange();
  };
  return { song: song.box, part: part.box, elements: [song.label, part.label], set };
}

/** The dialog for one reading picked in the lyrics. */
function openEditor(
  document: Document,
  surface: string,
  reading: string,
  song: Song | undefined,
  spot: Spot | undefined
): void {
  const { panel, close } = openDialog(document, `읽기 수정: ${surface}`, 420);
  const value = input(document, "읽기 (히라가나)", reading);
  const context = input(document, "문맥 (선택)");
  const status = make(document, "div", "color:#ff8a8a;min-height:1.5em");
  const saved = getExceptions().reading;
  const forPart =
    song &&
    spot &&
    saved.find(
      (entry) =>
        entry.songId === song.id &&
        entry.match === surface &&
        entry.spot &&
        sameSpot(entry.spot, spot)
    );
  const forSong = song && saved.find((entry) => same(entry, surface, song.id));
  // The one in effect here: the narrowest wins.
  const existing = forPart ?? forSong ?? saved.find((entry) => same(entry, surface));
  // A rule for one place needs no context to pick it out.
  const scope = scopeOptions(document, () => {
    context.disabled = scope?.part.checked ?? false;
    context.style.opacity = context.disabled ? "0.5" : "1";
  });

  const save = () => {
    const entry = buildReadingEntry(
      context.value,
      surface,
      value.value,
      scope.song.checked ? song : undefined,
      scope.part.checked ? spot : undefined
    );
    if (!entry) {
      status.textContent = "대상은 문맥에 포함되어야 하고 읽기는 비울 수 없습니다.";
      return;
    }
    updateExceptions((store) => {
      // Saved more widely than before: the narrower reading would otherwise still hide it here.
      let next = store;
      if (!entry.spot && forPart) next = withoutEntry(next, forPart.id);
      if (!entry.songId && forSong) next = withoutEntry(next, forSong.id);
      return withEntry(next, entry);
    });
    close();
  };
  for (const field of [value, context]) {
    field.style.width = "100%";
    field.addEventListener("keydown", (event) => {
      // Enter that only finishes composing kana is not a submit.
      if (event.key === "Enter" && !event.isComposing) save();
    });
  }

  const submit = button(document, "저장", true);
  submit.addEventListener("click", save);
  const list = button(document, "예외 목록");
  list.addEventListener("click", () => openExceptions(document));
  const cancel = button(document, "취소");
  cancel.addEventListener("click", close);
  const actions = row(document, submit, cancel, list);
  if (existing) {
    const remove = button(
      document,
      existing.spot ? "이 부분 예외 삭제" : existing.songId ? "이 곡 예외 삭제" : "저장한 예외 삭제"
    );
    remove.addEventListener("click", () => {
      updateExceptions((store) => withoutEntry(store, existing.id));
      close();
    });
    actions.append(remove);
  }

  panel.append(
    value,
    context,
    make(document, "small", "opacity:.7", HINT),
    ...scope.elements,
    status,
    actions
  );
  scope.set({ song, hasSpot: !!spot, onlySong: !!(forPart || forSong), onlyPart: !!forPart });
  value.focus();
  value.select();
}

/** The list of saved readings. */
export function openExceptions(document: Document): void {
  const { panel, close } = openDialog(document, "후리가나 읽기 예외", 560);
  const search = input(document, "검색");
  const list = make(document, "div", "display:flex;flex-direction:column;gap:4px;max-height:40vh;overflow:auto;flex-shrink:0");
  const context = input(document, "문맥 (선택)");
  const target = input(document, "대상 한자");
  const reading = input(document, "읽기 (히라가나)");
  const status = make(document, "div", "opacity:.85;min-height:1.5em");
  for (const field of [context, target, reading]) field.style.flex = "1 1 120px";
  const song = playingSong();
  const scope = scopeOptions(document);
  // The entry being edited: its song and place need not be the ones playing.
  let edited: ReadingException | undefined;
  const editedSong = (): Song | undefined =>
    edited?.songId ? { id: edited.songId, title: edited.songTitle ?? edited.songId } : song;
  const reset = () => {
    edited = undefined;
    scope.set({ song, hasSpot: false, onlySong: false, onlyPart: false });
  };

  const render = () => {
    const query = search.value.trim().toLowerCase();
    const entries = getExceptions().reading.filter(
      (entry) =>
        !query || [entry.match, entry.reading].some((text) => text.toLowerCase().includes(query))
    );
    list.replaceChildren(
      ...entries.map((entry) => {
        const toggle = make(document, "input", "width:16px;height:16px", "", {
          type: "checkbox",
          title: "사용",
        });
        toggle.checked = entry.enabled;
        toggle.addEventListener("change", () => {
          updateExceptions((store) => withEntryEnabled(store, entry.id, toggle.checked));
          render();
        });
        const word = make(
          document,
          "button",
          `flex:1;text-align:left;background:none;border:0;color:#fff;font:inherit;font-size:16px;cursor:pointer;opacity:${entry.enabled ? 1 : 0.45}`,
          "",
          { type: "button", title: "눌러서 수정" }
        );
        const ruby = document.createElement("ruby");
        ruby.append(entry.match.slice(entry.start, entry.end));
        ruby.append(make(document, "rt", "font-size:.7em", entry.reading));
        word.append(entry.match.slice(0, entry.start), ruby, entry.match.slice(entry.end));
        if (entry.songId) {
          const where = entry.spot ? ` · 이 부분: ${entry.spot.text}` : " 한정";
          word.append(
            make(
              document,
              "small",
              "opacity:.6;font-size:12px",
              `  ${entry.songTitle ?? "곡 한정"}${where}`
            )
          );
        }
        word.addEventListener("click", () => {
          context.value = entry.start === 0 && entry.end === entry.match.length ? "" : entry.match;
          target.value = entry.match.slice(entry.start, entry.end);
          reading.value = entry.reading;
          edited = entry;
          scope.set({
            song: editedSong(),
            hasSpot: !!entry.spot,
            onlySong: !!entry.songId,
            onlyPart: !!entry.spot,
          });
          reading.focus();
        });
        const remove = button(document, "삭제");
        remove.addEventListener("click", () => {
          updateExceptions((store) => withoutEntry(store, entry.id));
          render();
        });
        const line = row(document, toggle, word, remove);
        line.style.flexWrap = "nowrap";
        return line;
      })
    );
    if (entries.length === 0) {
      list.append(
        make(document, "div", "opacity:.7", "예외가 없습니다. 가사의 후리가나를 오른쪽 클릭해도 추가할 수 있습니다.")
      );
    }
  };
  search.addEventListener("input", render);

  const add = () => {
    const entry = buildReadingEntry(
      context.value,
      target.value,
      reading.value,
      scope.song.checked ? editedSong() : undefined,
      // A place belongs to the word it was picked on.
      scope.part.checked && edited?.match === target.value.trim() ? edited.spot : undefined
    );
    if (!entry) {
      status.textContent = "대상은 문맥에 포함되어야 하고 읽기는 비울 수 없습니다.";
      return;
    }
    status.textContent = "";
    updateExceptions((store) => withEntry(store, entry));
    context.value = target.value = reading.value = "";
    reset();
    render();
  };
  const addButton = button(document, "추가 / 수정", true);
  addButton.addEventListener("click", add);
  for (const field of [context, target, reading]) {
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) add();
    });
  }

  const load = (text: string) => {
    const incoming = parseExport(text);
    if (!incoming) {
      status.textContent = "예외 내보내기 파일이 아닙니다.";
      return;
    }
    updateExceptions((store) => mergeStores(store, incoming));
    status.textContent = `${incoming.reading.length}개 항목을 가져왔습니다.`;
    render();
  };
  const file = make(document, "input", "display:none", "", { type: "file", accept: ".json" });
  file.addEventListener("change", async () => {
    const chosen = file.files?.[0];
    file.value = "";
    if (chosen) load(await chosen.text());
  });
  const pasted = make(document, "textarea", `${INPUT};width:100%;display:none`, "", {
    rows: "4",
    placeholder: "내보낸 내용을 여기에 붙여넣으세요",
  });
  pasted.addEventListener("input", () => {
    if (parseExport(pasted.value)) {
      load(pasted.value);
      pasted.value = "";
    }
  });

  const importFile = button(document, "파일에서 가져오기");
  importFile.addEventListener("click", () => file.click());
  const importText = button(document, "붙여넣어 가져오기");
  importText.addEventListener("click", () => {
    pasted.style.display = "block";
    pasted.focus();
  });
  const copy = button(document, "내보내기 (복사)");
  copy.addEventListener("click", async () => {
    const text = JSON.stringify(getExceptions(), null, 2);
    try {
      await document.defaultView.navigator.clipboard.writeText(text);
      status.textContent = "클립보드에 복사했습니다.";
    } catch {
      pasted.style.display = "block";
      pasted.value = text;
      pasted.select();
      status.textContent = "아래 내용을 직접 복사하세요.";
    }
  });
  const done = button(document, "닫기");
  done.addEventListener("click", close);

  panel.append(
    search,
    list,
    row(document, context, target, reading, addButton),
    ...scope.elements,
    make(document, "small", "opacity:.7", HINT),
    row(document, importFile, importText, copy, done),
    pasted,
    file,
    status
  );
  reset();
  render();
}

const LYRICS = "#SpicyLyricsPage .LyricsContent";
// Readings are small: a press just beside one still counts.
const SLACK = 4;

const distance = (box: DOMRect, x: number, y: number): number =>
  Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));

/**
 * The reading under the pointer. Judged by position, not by which element the event landed on:
 * the lyrics extension's own boxes and effects can take the event in the reading's place.
 */
function readingAt(document: Document, x: number, y: number): HTMLElement | undefined {
  for (const rt of document.querySelectorAll<HTMLElement>(`${LYRICS} .line rt`)) {
    if (distance(rt.getBoundingClientRect(), x, y) <= SLACK) return rt.parentElement;
  }
  return undefined;
}

/** The reading closest to the pointer in the line that was pressed. */
function nearestReading(line: Element, x: number, y: number): HTMLElement | undefined {
  const measured = [...line.querySelectorAll<HTMLElement>("rt")].map((rt) => ({
    ruby: rt.parentElement,
    // The reading together with the kanji under it.
    far: Math.min(
      distance(rt.getBoundingClientRect(), x, y),
      distance(rt.parentElement.getBoundingClientRect(), x, y)
    ),
  }));
  return measured.sort((a, b) => a.far - b.far)[0]?.ruby;
}

function edit(event: Event, document: Document, ruby: HTMLElement | undefined): void {
  if (!ruby?.dataset.surface) return;
  event.preventDefault();
  event.stopPropagation();
  document.defaultView.getSelection()?.removeAllRanges();
  const line = ruby.closest<HTMLElement>(".line");
  const position = line ? positionOfLine(line) : undefined;
  openEditor(
    document,
    ruby.dataset.surface,
    ruby.dataset.reading ?? "",
    line && songOfLine(line),
    position === undefined
      ? undefined
      : spotOf(readLine(line).text, position, Number(ruby.dataset.start))
  );
}

/**
 * In a window's lyrics: a right-click on a line edits the reading nearest to it, and so does a
 * double-click on a reading. Listens ahead of the lyrics extension, so a press on a reading does
 * not also seek.
 */
export function attachEditing(document: Document): void {
  const inLyrics = (event: Event) => !!(event.target as Element).closest?.(LYRICS);
  document.addEventListener(
    "click",
    (event) => {
      if (inLyrics(event) && readingAt(document, event.clientX, event.clientY)) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );
  document.addEventListener(
    "dblclick",
    (event) => {
      if (!inLyrics(event)) return;
      edit(event, document, readingAt(document, event.clientX, event.clientY));
    },
    true
  );
  document.addEventListener(
    "contextmenu",
    (event) => {
      if (!inLyrics(event)) return;
      const line = (event.target as Element).closest(".line");
      if (line) edit(event, document, nearestReading(line, event.clientX, event.clientY));
    },
    true
  );
}
