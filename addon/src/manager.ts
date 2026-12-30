import { button, checkbox, make, openDialog, row } from "./dialog.ts";
import { renderExceptions } from "./editor.ts";
import { renderTranslationSettings } from "./panel.ts";

/** The add-on's one window: its switches, the translation settings and the saved readings. */

export type Tab = "general" | "translation" | "exceptions";

/** A switch that takes effect as soon as it is flipped. */
export type Toggle = {
  label: string;
  hint: string;
  get: () => boolean;
  set: (on: boolean) => void;
};

const TABS: [Tab, string][] = [
  ["general", "일반"],
  ["translation", "번역"],
  ["exceptions", "읽기 예외"],
];

function renderToggles(document: Document, panel: HTMLElement, toggles: Toggle[]): void {
  for (const toggle of toggles) {
    const { label, box } = checkbox(document, toggle.label);
    box.checked = toggle.get();
    box.addEventListener("change", () => toggle.set(box.checked));
    const block = make(document, "div", "display:flex;flex-direction:column;gap:2px");
    block.append(label, make(document, "small", "opacity:.7;margin-left:24px", toggle.hint));
    panel.append(block);
  }
}

export function openManager(
  document: Document,
  tab: Tab,
  toggles: Toggle[],
  onTranslationSaved: () => void
): void {
  const { panel, close } = openDialog(document, "후리가나·번역", 580);
  const body = make(document, "div", "display:flex;flex-direction:column;gap:14px");

  const tabs = TABS.map(([name, text]) => {
    const element = button(document, text);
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
    if (name === "general") renderToggles(document, body, toggles);
    else if (name === "translation") {
      renderTranslationSettings(document, body, onTranslationSaved);
    } else renderExceptions(document, body);
  }

  const done = button(document, "닫기");
  done.addEventListener("click", close);
  panel.append(
    row(document, ...tabs.map((each) => each.element)),
    body,
    row(document, done)
  );
  show(tab);
}
