import { button, INPUT, make, row } from "./dialog.ts";
import {
  DEFAULT_MODEL,
  loadSettings,
  type LlmProvider,
  type Provider,
  saveSettings,
} from "./settings.ts";
import { clearTranslationCache } from "./translate/pipeline.ts";

/** The translation tab of the settings window. */

const LANGUAGES: [string, string][] = [
  ["ko", "한국어"],
  ["en", "영어"],
  ["ja", "일본어"],
  ["zh-CN", "중국어(간체)"],
  ["zh-TW", "중국어(번체)"],
  ["es", "스페인어"],
  ["fr", "프랑스어"],
  ["de", "독일어"],
];

const PROVIDERS: [Provider, string][] = [
  ["google", "Google 번역 (키 필요 없음)"],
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

  const target = select(document, LANGUAGES, settings.target);
  const provider = select(document, PROVIDERS, settings.provider);
  const model = input(document, "text", "");
  const key = input(document, "password", "");
  key.autocomplete = "off";
  const revision = box(document, settings.revision);
  const aiReadings = box(document, settings.aiReadings);
  const prompt = make(document, "textarea", FULL, "", { rows: "3" });
  prompt.value = settings.prompt;

  const llmFields = [
    field(document, "모델", model, "비워 두면 회색으로 보이는 기본 모델을 씁니다."),
    field(document, "API 키", key, "이 PC의 Spotify 저장소에 암호화 없이 저장됩니다."),
    field(document, "2차 교정", revision, "1차 번역을 한 번 더 손봅니다. 요청이 하나 늘어납니다."),
    field(
      document,
      "AI 후리가나 보정",
      aiReadings,
      "일본어 곡마다 요청이 하나 늘어납니다. 노래에서 부르는 읽기로 바꿉니다. 고정 읽기 규칙이 우선합니다."
    ),
    field(document, "추가 지침", prompt, "번역에 쓰며, 기본 규칙 뒤에 덧붙입니다."),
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
  const clear = button(document, "번역 캐시 지우기");
  clear.addEventListener("click", () => {
    clearTranslationCache();
    status.textContent = "저장해 둔 번역과 AI 읽기를 지웠습니다.";
  });
  const save = button(document, "저장", true);
  save.type = "submit";

  form.append(
    field(document, "번역 언어", target),
    field(document, "번역 엔진", provider),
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
    status.textContent = "저장했습니다.";
    onSave();
  });
  panel.append(form);
}
