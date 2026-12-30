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
import { button, checkbox, INPUT, input, make, openDialog, row } from "./dialog.ts";
import {
  deleteException,
  getExceptions,
  lastDeleted,
  undoDelete,
  updateExceptions,
} from "./exceptions.ts";
import { readLine } from "../../src/utils/Lyrics/Furigana/ruby.ts";
import { positionOfLine, songOfLine } from "./furigana.ts";
import { t } from "./i18n.ts";
import { playingSong } from "./song.ts";

/** Correcting readings: right-click one in the lyrics, or manage the list in the settings window. */

type OpenList = (document: Document) => void;

const same = (entry: ReadingException, surface: string, songId?: string) =>
  entry.match === surface &&
  entry.start === 0 &&
  entry.end === surface.length &&
  entry.songId === songId &&
  !entry.spot;

const songText = (song: Song | undefined) =>
  song ? t("scope.song", { title: song.title }) : t("scope.noSong");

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
    part.caption.textContent = t(of.hasSpot ? "scope.part" : "scope.pickPart");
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
  spot: Spot | undefined,
  openList: OpenList
): void {
  const { panel, close } = openDialog(document, t("editor.title", { word: surface }), 420);
  const value = input(document, t("field.reading"), reading);
  const context = input(document, t("field.context"));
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
      status.textContent = t("entry.invalid");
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

  const submit = button(document, t("save"), true);
  submit.addEventListener("click", save);
  const list = button(document, t("editor.list"));
  list.addEventListener("click", () => openList(document));
  const cancel = button(document, t("cancel"));
  cancel.addEventListener("click", close);
  const actions = row(document, submit, cancel, list);
  if (existing) {
    const remove = button(
      document,
      t(existing.spot ? "delete.spot" : existing.songId ? "delete.song" : "delete.saved")
    );
    remove.addEventListener("click", () => {
      deleteException(existing.id);
      close();
    });
    actions.append(remove);
  }

  panel.append(
    value,
    context,
    make(document, "small", "opacity:.7", t("hint.context")),
    ...scope.elements,
    status,
    actions
  );
  scope.set({ song, hasSpot: !!spot, onlySong: !!(forPart || forSong), onlyPart: !!forPart });
  value.focus();
  value.select();
}

/** The list of saved readings, drawn into `panel`. */
export function renderExceptions(document: Document, panel: HTMLElement): void {
  const search = input(document, t("field.search"));
  const list = make(document, "div", "display:flex;flex-direction:column;gap:4px;max-height:40vh;overflow:auto;flex-shrink:0");
  const context = input(document, t("field.context"));
  const target = input(document, t("field.target"));
  const reading = input(document, t("field.reading"));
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

  const undo = button(document, t("undo.button"));
  const gone = make(document, "span", "opacity:.85");
  const undoRow = row(document, undo, gone);
  undo.addEventListener("click", () => {
    status.textContent = t(undoDelete() ? "undo.done" : "undo.conflict");
    render();
  });

  const render = () => {
    const last = lastDeleted();
    undoRow.style.display = last ? "flex" : "none";
    if (last) {
      gone.textContent = t("undo.deleted", {
        word: last.match.slice(last.start, last.end),
        reading: last.reading,
      });
    }
    const query = search.value.trim().toLowerCase();
    const entries = getExceptions().reading.filter(
      (entry) =>
        !query || [entry.match, entry.reading].some((text) => text.toLowerCase().includes(query))
    );
    list.replaceChildren(
      ...entries.map((entry) => {
        const toggle = make(document, "input", "width:16px;height:16px", "", {
          type: "checkbox",
          title: t("list.use"),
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
          { type: "button", title: t("list.edit") }
        );
        const ruby = document.createElement("ruby");
        ruby.append(entry.match.slice(entry.start, entry.end));
        ruby.append(make(document, "rt", "font-size:.7em", entry.reading));
        word.append(entry.match.slice(0, entry.start), ruby, entry.match.slice(entry.end));
        if (entry.songId) {
          const title = entry.songTitle;
          const where = !title
            ? t("list.unknownSong")
            : entry.spot
              ? t("list.spot", { title, text: entry.spot.text })
              : t("list.song", { title });
          word.append(make(document, "small", "opacity:.6;font-size:12px", `  ${where}`));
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
        const remove = button(document, t("delete"));
        remove.addEventListener("click", () => {
          deleteException(entry.id);
          status.textContent = "";
          render();
        });
        const line = row(document, toggle, word, remove);
        line.style.flexWrap = "nowrap";
        return line;
      })
    );
    if (entries.length === 0) {
      list.append(
        make(document, "div", "opacity:.7", t("list.empty"))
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
      status.textContent = t("entry.invalid");
      return;
    }
    status.textContent = "";
    updateExceptions((store) => withEntry(store, entry));
    context.value = target.value = reading.value = "";
    reset();
    render();
  };
  const addButton = button(document, t("list.add"), true);
  addButton.addEventListener("click", add);
  for (const field of [context, target, reading]) {
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) add();
    });
  }

  const load = (text: string) => {
    const incoming = parseExport(text);
    if (!incoming) {
      status.textContent = t("import.invalid");
      return;
    }
    updateExceptions((store) => mergeStores(store, incoming));
    status.textContent = t("import.done", { count: incoming.reading.length });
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
    placeholder: t("import.placeholder"),
  });
  pasted.addEventListener("input", () => {
    if (parseExport(pasted.value)) {
      load(pasted.value);
      pasted.value = "";
    }
  });

  const importFile = button(document, t("import.file"));
  importFile.addEventListener("click", () => file.click());
  const importText = button(document, t("import.paste"));
  importText.addEventListener("click", () => {
    pasted.style.display = "block";
    pasted.focus();
  });
  const copy = button(document, t("export.button"));
  copy.addEventListener("click", async () => {
    const text = JSON.stringify(getExceptions(), null, 2);
    try {
      await document.defaultView.navigator.clipboard.writeText(text);
      status.textContent = t("export.copied");
    } catch {
      pasted.style.display = "block";
      pasted.value = text;
      pasted.select();
      status.textContent = t("export.manual");
    }
  });
  panel.append(
    search,
    list,
    undoRow,
    row(document, context, target, reading, addButton),
    ...scope.elements,
    make(document, "small", "opacity:.7", t("hint.context")),
    row(document, importFile, importText, copy),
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

function edit(
  event: Event,
  document: Document,
  ruby: HTMLElement | undefined,
  openList: OpenList
): void {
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
      : spotOf(readLine(line).text, position, Number(ruby.dataset.start)),
    openList
  );
}

/**
 * In a window's lyrics: a right-click on a line edits the reading nearest to it, and so does a
 * double-click on a reading. Listens ahead of the lyrics extension, so a press on a reading does
 * not also seek.
 */
export function attachEditing(document: Document, openList: OpenList): void {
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
      edit(event, document, readingAt(document, event.clientX, event.clientY), openList);
    },
    true
  );
  document.addEventListener(
    "contextmenu",
    (event) => {
      if (!inLyrics(event)) return;
      const line = (event.target as Element).closest(".line");
      if (!line) return;
      edit(event, document, nearestReading(line, event.clientX, event.clientY), openList);
    },
    true
  );
}
