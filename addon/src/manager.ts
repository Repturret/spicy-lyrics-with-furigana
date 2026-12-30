import { button, checkbox, INPUT, make, openDialog, row } from "./dialog.ts";
import { renderExceptions } from "./editor.ts";
import {
  APP_NAME,
  language,
  LANGUAGE_NAMES,
  type LanguageChoice,
  languageChoice,
  type MessageKey,
  setLanguageChoice,
  t,
} from "./i18n.ts";
import { renderTranslationSettings } from "./panel.ts";

/** The add-on's one window: its switches, the translation settings and the saved readings. */

export type Tab = "general" | "translation" | "exceptions";

/** A switch that takes effect as soon as it is flipped. */
export type Toggle = {
  label: MessageKey;
  hint: MessageKey;
  get: () => boolean;
  set: (on: boolean) => void;
};

export type ManagerOptions = {
  toggles: Toggle[];
  onTranslationSaved: () => void;
  onLanguage: () => void;
};

const TABS: [Tab, MessageKey][] = [
  ["general", "tab.general"],
  ["translation", "tab.translation"],
  ["exceptions", "tab.exceptions"],
];

function renderToggles(document: Document, panel: HTMLElement, toggles: Toggle[]): void {
  for (const toggle of toggles) {
    const { label, box } = checkbox(document, t(toggle.label));
    box.checked = toggle.get();
    box.addEventListener("change", () => toggle.set(box.checked));
    const block = make(document, "div", "display:flex;flex-direction:column;gap:2px");
    block.append(label, make(document, "small", "opacity:.7;margin-left:24px", t(toggle.hint)));
    panel.append(block);
  }
}

function languageList(document: Document, onChange: () => void): HTMLElement {
  const list = make(document, "select", `${INPUT};align-self:flex-start`, "", { "data-language": "" });
  const options: [LanguageChoice, string][] = [["auto", t("language.auto")], ...LANGUAGE_NAMES];
  for (const [value, text] of options) {
    list.append(make(document, "option", "", text, { value }));
  }
  list.value = languageChoice();
  list.addEventListener("change", () => {
    setLanguageChoice(list.value as LanguageChoice);
    onChange();
  });
  const block = make(document, "label", "display:flex;flex-direction:column;gap:6px");
  block.append(make(document, "span", "", t("language.label")), list);
  return block;
}

export function openManager(
  document: Document,
  tab: Tab,
  options: ManagerOptions,
  notice = ""
): void {
  const { panel, close } = openDialog(document, APP_NAME, 580);
  const body = make(document, "div", "display:flex;flex-direction:column;gap:14px");

  const drawnIn = language();
  // Drawn again in the new language. Text of Spicy Lyrics' own that is already in Korean stays so.
  const relabel = () => {
    options.onLanguage();
    const restart = drawnIn === "ko" && language() !== "ko";
    openManager(document, "general", options, restart ? t("language.restart") : "");
  };

  const tabs = TABS.map(([name, text]) => {
    const element = button(document, t(text));
    element.setAttribute("role", "tab");
    element.addEventListener("click", () => show(name));
    return { name, element };
  });
  function show(name: Tab): void {
    for (const each of tabs) {
      const active = each.name === name;
      each.element.setAttribute("aria-selected", String(active));
      each.element.style.background = active ? "#fff" : "rgba(255,255,255,.12)";
      each.element.style.color = active ? "#000" : "#fff";
    }
    body.replaceChildren();
    if (name === "general") {
      renderToggles(document, body, options.toggles);
      body.append(languageList(document, relabel));
      if (notice) body.append(make(document, "div", "opacity:.85", notice));
    } else if (name === "translation") {
      renderTranslationSettings(document, body, options.onTranslationSaved);
    } else renderExceptions(document, body);
  }

  const done = button(document, t("close"));
  done.addEventListener("click", close);
  panel.append(
    row(document, ...tabs.map((each) => each.element)),
    body,
    row(document, done)
  );
  show(tab);
}
