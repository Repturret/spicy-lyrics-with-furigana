import { button, INPUT, make, row } from "./dialog.ts";
import { t } from "./i18n.ts";
import {
  DEFAULT_MODEL,
  loadSettings,
  type LlmProvider,
  type Provider,
  saveSettings,
} from "./settings.ts";
import { clearTranslationCache } from "./translate/pipeline.ts";

/** The translation tab of the settings window. */

const TARGETS = ["ko", "en", "ja", "zh-CN", "zh-TW", "es", "fr", "de"] as const;

const providers = (): [Provider, string][] => [
  ["google", t("engine.google")],
  ["openai", "OpenAI"],
  ["anthropic", "Anthropic (Claude)"],
  ["gemini", "Google Gemini"],
];

function field(document: Document, label: string, control: HTMLElement, hint = ""): HTMLElement {
  const wrap = make(document, "label", "display:flex;flex-direction:column;gap:6px");
  wrap.append(make(document, "span", "", label), control);
  if (hint) wrap.append(make(document, "small", "opacity:.7", hint));
  return wrap;
}

const FULL = `${INPUT};width:100%`;

function select(document: Document, options: [string, string][], value: string): HTMLSelectElement {
  const element = make(document, "select", FULL);
  for (const [optionValue, text] of options) {
    element.append(make(document, "option", "", text, { value: optionValue }));
  }
  element.value = value;
  return element;
}

function input(document: Document, type: string, value: string): HTMLInputElement {
  const element = make(document, "input", FULL, "", { type });
  element.value = value;
  return element;
}

function box(document: Document, checked: boolean): HTMLInputElement {
  const element = make(document, "input", "width:18px;height:18px;align-self:flex-start", "", {
    type: "checkbox",
  });
  element.checked = checked;
  return element;
}

export function renderTranslationSettings(
  document: Document,
  panel: HTMLElement,
  onSave: () => void
): void {
  const settings = loadSettings();
  const form = make(document, "form", "display:flex;flex-direction:column;gap:16px");

  const target = select(
    document,
    TARGETS.map((code): [string, string] => [code, t(`target.${code}`)]),
    settings.target
  );
  const provider = select(document, providers(), settings.provider);
  const model = input(document, "text", "");
  const key = input(document, "password", "");
  key.autocomplete = "off";
  const revision = box(document, settings.revision);
  const aiReadings = box(document, settings.aiReadings);
  const prompt = make(document, "textarea", FULL, "", { rows: "3" });
  prompt.value = settings.prompt;

  const llmFields = [
    field(document, t("model.label"), model, t("model.hint")),
    field(document, t("key.label"), key, t("key.hint")),
    field(document, t("revision.label"), revision, t("revision.hint")),
    field(document, t("aiReadings.label"), aiReadings, t("aiReadings.hint")),
    field(document, t("prompt.label"), prompt, t("prompt.hint")),
  ];

  // Each provider keeps its own model and key while the tab is open.
  let shown: Provider = settings.provider;
  const keep = () => {
    if (shown === "google") return;
    settings.models[shown] = model.value.trim();
    settings.keys[shown] = key.value.trim();
  };
  const show = () => {
    shown = provider.value as Provider;
    const llm = shown !== "google";
    llmFields.forEach((element) => (element.style.display = llm ? "flex" : "none"));
    if (!llm) return;
    model.value = settings.models[shown as LlmProvider] ?? "";
    model.placeholder = DEFAULT_MODEL[shown as LlmProvider];
    key.value = settings.keys[shown as LlmProvider] ?? "";
  };
  provider.addEventListener("change", () => {
    keep();
    show();
  });
  show();

  const status = make(document, "div", "opacity:.85;min-height:1.5em");
  const clear = button(document, t("cache.clear"));
  clear.addEventListener("click", () => {
    clearTranslationCache();
    status.textContent = t("cache.cleared");
  });
  const save = button(document, t("save"), true);
  save.type = "submit";

  form.append(
    field(document, t("target.label"), target),
    field(document, t("engine.label"), provider),
    ...llmFields,
    row(document, save, clear),
    status
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    keep();
    // The on/off switch lives on another tab and may have changed since this one was drawn.
    saveSettings({
      ...loadSettings(),
      target: target.value,
      provider: provider.value as Provider,
      revision: revision.checked,
      aiReadings: aiReadings.checked,
      prompt: prompt.value,
      models: settings.models,
      keys: settings.keys,
    });
    status.textContent = t("saved");
    onSave();
  });
  panel.append(form);
}
