/**
 * The add-on's own dialogs, placed in whichever window asked, so they show over fullscreen and in
 * popup lyrics.
 */

export const INPUT =
  "box-sizing:border-box;padding:8px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:#242424;color:#fff;font:inherit;min-width:0";
type Attributes = { [key: string]: string };

export function make<K extends keyof HTMLElementTagNameMap>(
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

export function button(document: Document, text: string, primary = false): HTMLButtonElement {
  return make(
    document,
    "button",
    `padding:8px 16px;border-radius:20px;border:0;cursor:pointer;font:inherit;white-space:nowrap;background:${primary ? "#1ed760;color:#000" : "rgba(255,255,255,.12);color:#fff"}`,
    text,
    { type: "button" }
  );
}

export function input(document: Document, placeholder: string, value = ""): HTMLInputElement {
  const element = make(document, "input", INPUT, "", { type: "text", placeholder });
  element.value = value;
  element.spellcheck = false;
  element.autocomplete = "off";
  return element;
}

export function openDialog(document: Document, title: string, width: number) {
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

export function row(document: Document, ...children: HTMLElement[]): HTMLElement {
  const element = make(document, "div", "display:flex;gap:8px;flex-wrap:wrap;align-items:center");
  element.append(...children);
  return element;
}

export function checkbox(document: Document, text: string, style = "") {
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
