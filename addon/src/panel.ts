import {
  DEFAULT_MODEL,
  loadSettings,
  type LlmProvider,
  type Provider,
  saveSettings,
} from "./settings.ts";
import { clearTranslationCache } from "./translate/pipeline.ts";

/** The translation settings dialog. */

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

const INPUT =
  "width:100%;box-sizing:border-box;padding:8px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:#242424;color:#fff;font:inherit";

function field(label: string, control: HTMLElement, hint = ""): HTMLElement {
  const wrap = document.createElement("label");
  wrap.style.cssText = "display:flex;flex-direction:column;gap:6px";
  const title = document.createElement("span");
  title.textContent = label;
  wrap.append(title, control);
  if (hint) {
    const note = document.createElement("small");
    note.textContent = hint;
    note.style.opacity = "0.7";
    wrap.append(note);
  }
  return wrap;
}

function select(options: [string, string][], value: string): HTMLSelectElement {
  const element = document.createElement("select");
  element.style.cssText = INPUT;
  for (const [optionValue, text] of options) element.add(new Option(text, optionValue));
  element.value = value;
  return element;
}

function input(type: string, value: string): HTMLInputElement {
  const element = document.createElement("input");
  element.type = type;
  element.value = value;
  element.style.cssText = INPUT;
  return element;
}

export function openTranslationSettings(onSave: () => void): void {
  const settings = loadSettings();
  const form = document.createElement("form");
  form.style.cssText = "display:flex;flex-direction:column;gap:16px";

  const target = select(LANGUAGES, settings.target);
  const provider = select(PROVIDERS, settings.provider);
  const model = input("text", "");
  const key = input("password", "");
  key.autocomplete = "off";
  const revision = input("checkbox", "");
  revision.checked = settings.revision;
  revision.style.cssText = "width:18px;height:18px;align-self:flex-start";
  const aiReadings = input("checkbox", "");
  aiReadings.checked = settings.aiReadings;
  aiReadings.style.cssText = revision.style.cssText;
  const prompt = document.createElement("textarea");
  prompt.value = settings.prompt;
  prompt.rows = 3;
  prompt.style.cssText = INPUT;

  const modelField = field("모델", model, "비워 두면 회색으로 보이는 기본 모델을 씁니다.");
  const keyField = field("API 키", key, "이 PC의 Spotify 저장소에 암호화 없이 저장됩니다.");
  const revisionField = field("2차 교정", revision, "1차 번역을 한 번 더 손봅니다. 요청이 하나 늘어납니다.");
  const promptField = field("추가 지침", prompt, "번역에 쓰며, 기본 규칙 뒤에 덧붙입니다.");
  const readingsField = field(
    "AI 후리가나 보정",
    aiReadings,
    "일본어 곡마다 요청이 하나 늘어납니다. 노래에서 부르는 읽기로 바꿉니다. 고정 읽기 규칙이 우선합니다."
  );
  const llmFields = [modelField, keyField, revisionField, readingsField, promptField];

  // Each provider keeps its own model and key while the dialog is open.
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

  const buttons = document.createElement("div");
  buttons.style.cssText = "display:flex;gap:10px;justify-content:flex-end";
  const button = (text: string, type: "submit" | "button", primary = false) => {
    const element = document.createElement("button");
    element.type = type;
    element.textContent = text;
    element.style.cssText = `padding:8px 18px;border-radius:20px;border:0;cursor:pointer;font:inherit;background:${primary ? "#1ed760;color:#000" : "rgba(255,255,255,.12);color:#fff"}`;
    return element;
  };
  const clear = button("번역 캐시 지우기", "button");
  clear.addEventListener("click", () => {
    clearTranslationCache();
    Spicetify.showNotification("번역 캐시를 지웠습니다.");
  });
  buttons.append(clear, button("저장", "submit", true));

  form.append(field("번역 언어", target), field("번역 엔진", provider), ...llmFields, buttons);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    keep();
    saveSettings({
      ...settings,
      target: target.value,
      provider: provider.value as Provider,
      revision: revision.checked,
      aiReadings: aiReadings.checked,
      prompt: prompt.value,
    });
    Spicetify.PopupModal.hide();
    onSave();
  });

  Spicetify.PopupModal.display({ title: "번역·후리가나 설정", content: form });
}
