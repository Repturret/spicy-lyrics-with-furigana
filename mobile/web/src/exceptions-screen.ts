import {
  deleteException,
  getExceptions,
  lastDeleted,
  undoDelete,
  updateExceptions,
} from "../../../lyrics-furigana/src/exceptions.ts";
import {
  buildReadingEntry,
  mergeStores,
  parseExport,
  type ReadingException,
  type Song,
  type Spot,
  withEntry,
  withEntryEnabled,
} from "../../../lyrics-furigana/src/engine/exceptions.ts";
import { bridge } from "./bridge.ts";
import { savedFor, savedWord } from "./editing.ts";
import { closeSheet, openSheet } from "./sheet.ts";
import { button, make } from "./view.ts";

/** Correcting one reading, and the list of the saved ones. */

const HINT =
  "문맥은 선택입니다. 문맥을 被告人前, 대상을 前로 하면 被告人 뒤의 前에만 적용됩니다. 비우면 대상이 홀로 쓰인 모든 곳에 적용됩니다.";

/** A word pressed in the lyrics, a saved entry picked in the list, or neither for a new one. */
export type Editing = {
  song?: Song;
  word?: { surface: string; reading: string; spot: Spot };
  entry?: ReadingException;
};

function textField(label: string, value = ""): { wrap: HTMLElement; box: HTMLInputElement } {
  const box = make("input");
  box.type = "text";
  box.value = value;
  box.autocomplete = "off";
  box.autocapitalize = "off";
  box.spellcheck = false;
  const wrap = make("label", "field");
  wrap.append(make("span", "", label), box);
  return { wrap, box };
}

function checkField(label: string, checked: boolean, disabled: boolean) {
  const box = make("input");
  box.type = "checkbox";
  box.checked = checked && !disabled;
  box.disabled = disabled;
  const wrap = make("label", disabled ? "toggle unavailable" : "toggle");
  wrap.append(make("span", "", label), box);
  return { wrap, box };
}

const wholeWord = (entry: ReadingException): boolean =>
  entry.start === 0 && entry.end === entry.match.length;

export function openEditor({ song: playing, word, entry }: Editing, changed = () => {}): void {
  // A saved entry keeps its own song and place, which need not be the ones playing.
  const song = entry?.songId
    ? { id: entry.songId, title: entry.songTitle ?? entry.songId }
    : playing;
  const spot = word?.spot ?? entry?.spot;
  const found = word && savedFor(getExceptions(), word.surface, song, spot);
  // For a pressed word, the one in effect there: the narrowest wins.
  const existing = entry ?? found?.part ?? found?.song ?? found?.everywhere;

  const target = textField("대상 한자", entry?.match.slice(entry.start, entry.end));
  const reading = textField("읽기 (히라가나)", word?.reading ?? entry?.reading);
  const context = textField("문맥 (선택)", entry && !wholeWord(entry) ? entry.match : "");
  const forSong = checkField(
    song ? `이 곡 한정 (${song.title})` : "이 곡 한정 (재생 중인 곡 없음)",
    !!(entry?.songId || found?.part || found?.song),
    !song
  );
  const forPart = checkField(
    spot ? "이 부분 한정 (이 줄의 이 자리만)" : "이 부분 한정 (가사에서 단어를 길게 눌러 지정)",
    !!(entry?.spot || found?.part),
    !spot
  );
  // A rule for one place needs no context to pick it out.
  const follow = () => {
    context.box.disabled = forPart.box.checked;
    context.wrap.classList.toggle("unavailable", forPart.box.checked);
  };
  forSong.box.addEventListener("change", () => {
    if (!forSong.box.checked) forPart.box.checked = false;
    follow();
  });
  forPart.box.addEventListener("change", () => {
    if (forPart.box.checked) forSong.box.checked = true;
    follow();
  });
  follow();

  const status = make("p", "status warning");
  const close = () => closeSheet("editor");
  const save = () => {
    const surface = word?.surface ?? target.box.value.trim();
    // A place belongs to the word it was picked on.
    const place = word || entry?.match === surface ? spot : undefined;
    const next = buildReadingEntry(
      context.box.value,
      surface,
      reading.box.value,
      forSong.box.checked ? song : undefined,
      forPart.box.checked ? place : undefined
    );
    if (!next) {
      status.textContent = "대상은 문맥에 포함되어야 하고 읽기는 비울 수 없습니다.";
      return;
    }
    updateExceptions((store) => (found ? savedWord(store, next, found) : withEntry(store, next)));
    close();
    changed();
  };
  for (const { box } of [target, reading, context]) {
    box.addEventListener("keydown", (event) => {
      // Enter that only finishes composing kana is not a submit.
      if (event.key === "Enter" && !event.isComposing) save();
    });
  }

  const form = make("div", "form");
  form.append(
    ...(word ? [] : [target.wrap]),
    reading.wrap,
    context.wrap,
    make("p", "hint", HINT),
    forSong.wrap,
    forPart.wrap,
    status
  );
  const extras = make("div", "extras");
  if (existing) {
    const label = existing.spot
      ? "이 부분 예외 삭제"
      : existing.songId
        ? "이 곡 예외 삭제"
        : "저장한 예외 삭제";
    extras.append(
      button(
        label,
        () => {
          deleteException(existing.id);
          close();
          changed();
        },
        "wide"
      )
    );
  }
  if (word) {
    extras.append(
      button(
        "예외 목록",
        () => {
          close();
          openList(playing);
        },
        "wide"
      )
    );
  }
  form.append(extras);
  const actions = make("div", "actions");
  actions.append(button("취소", close, "wide"), button("저장", save, "wide primary"));
  const title = word ? `읽기 수정: ${word.surface}` : entry ? "예외 수정" : "예외 추가";

  const card = make("div", "card");
  card.setAttribute("role", "dialog");
  card.append(make("h2", "", title), form, actions);
  const backdrop = make("div", "backdrop");
  backdrop.append(card);
  // A tap outside the popup is a cancel.
  backdrop.addEventListener("click", (event) => event.target === backdrop && close());
  openSheet("editor", [backdrop]);
}

export function openList(song: Song | undefined): void {
  const search = textField("검색");
  const list = make("div", "entries");
  const status = make("p", "status");

  const gone = make("span");
  const undo = make("div", "undo");
  undo.append(
    gone,
    button(
      "실행 취소",
      () => {
        status.textContent = undoDelete()
          ? "되돌렸습니다."
          : "같은 항목이 새로 저장돼 있어 되돌리지 않았습니다.";
        render();
      },
      "wide"
    )
  );

  const row = (entry: ReadingException): HTMLElement => {
    const toggle = make("input");
    toggle.type = "checkbox";
    toggle.checked = entry.enabled;
    toggle.setAttribute("aria-label", "사용");
    toggle.addEventListener("change", () => {
      updateExceptions((store) => withEntryEnabled(store, entry.id, toggle.checked));
      render();
    });

    const word = button("", () => openEditor({ song, entry }, render), "word");
    const ruby = make("ruby");
    ruby.append(entry.match.slice(entry.start, entry.end), make("rt", "", entry.reading));
    const text = make("span");
    text.lang = "ja";
    text.append(entry.match.slice(0, entry.start), ruby, entry.match.slice(entry.end));
    word.append(text);
    if (entry.songId) {
      const where = entry.spot ? ` · 이 부분: ${entry.spot.text}` : " 한정";
      word.append(make("small", "", `${entry.songTitle ?? "곡 한정"}${where}`));
    }

    const remove = button(
      "삭제",
      () => {
        deleteException(entry.id);
        status.textContent = "";
        render();
      },
      "remove"
    );
    const item = make("div", entry.enabled ? "entry" : "entry off");
    item.append(toggle, word, remove);
    return item;
  };

  function render(): void {
    const last = lastDeleted();
    undo.hidden = !last;
    if (last) gone.textContent = `삭제함: ${last.match.slice(last.start, last.end)} → ${last.reading}`;
    const query = search.box.value.trim().toLowerCase();
    const entries = getExceptions().reading.filter(
      (entry) =>
        !query ||
        [entry.match, entry.reading, entry.songTitle ?? ""].some((text) =>
          text.toLowerCase().includes(query)
        )
    );
    list.replaceChildren(...entries.map(row));
    if (entries.length === 0) {
      list.append(
        make("p", "hint", "예외가 없습니다. 가사의 후리가나를 길게 눌러도 추가할 수 있습니다.")
      );
    }
  }
  search.box.addEventListener("input", render);

  const load = (text: string): boolean => {
    const incoming = parseExport(text);
    if (!incoming) {
      status.textContent = "예외 내보내기 내용이 아닙니다.";
      return false;
    }
    updateExceptions((store) => mergeStores(store, incoming));
    status.textContent = `${incoming.reading.length}개 항목을 가져왔습니다.`;
    render();
    return true;
  };

  const file = make("input");
  file.type = "file";
  file.hidden = true;
  file.addEventListener("change", async () => {
    const chosen = file.files?.[0];
    file.value = "";
    if (chosen) load(await chosen.text());
  });
  const pasted = make("textarea");
  pasted.rows = 4;
  pasted.placeholder = "내보낸 내용을 여기에 붙여넣으세요";
  pasted.hidden = true;
  pasted.addEventListener("input", () => {
    if (pasted.value.trim() && load(pasted.value)) pasted.value = "";
  });

  const transfer = make("div", "transfer");
  transfer.append(
    button("파일에서 가져오기", () => file.click(), "wide"),
    button(
      "붙여넣어 가져오기",
      () => {
        pasted.hidden = false;
        pasted.focus();
      },
      "wide"
    ),
    button(
      "내보내기 (복사)",
      () => {
        bridge().copy(JSON.stringify(getExceptions(), null, 2));
        status.textContent = "클립보드에 복사했습니다.";
      },
      "wide"
    )
  );

  const form = make("div", "form");
  form.append(
    search.wrap,
    button("예외 추가", () => openEditor({ song }, render), "wide"),
    list,
    transfer,
    pasted,
    file,
    status
  );
  const actions = make("div", "actions");
  actions.append(button("닫기", () => closeSheet("exceptions"), "wide"));
  openSheet("exceptions", [make("h2", "", "읽기 예외"), form, undo, actions]);
  render();
}
