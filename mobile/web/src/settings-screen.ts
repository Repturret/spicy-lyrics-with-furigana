import {
  DEFAULT_MODEL,
  loadSettings,
  type LlmProvider,
  type Provider,
  saveSettings,
} from "../../../lyrics-furigana/src/settings.ts";
import { clearTranslationCache } from "../../../lyrics-furigana/src/translate/pipeline.ts";
import { bridge } from "./bridge.ts";
import { HEIGHT, heightFrom } from "./follow.ts";
import { button, make } from "./view.ts";

const FURIGANA_KEY = "SpicyFurigana:enabled";
const HEIGHT_KEY = "lyrics:lineHeight";

export const lineHeightSetting = (): number => heightFrom(localStorage.getItem(HEIGHT_KEY));

export const furiganaOn = (): boolean => localStorage.getItem(FURIGANA_KEY) !== "off";

const LOCK_KEY = "lyrics:overLock";

export const overLockOn = (): boolean => localStorage.getItem(LOCK_KEY) !== "off";

const THEME_KEY = "lyrics:theme";

export const lightOn = (): boolean => localStorage.getItem(THEME_KEY) === "light";

export function applyTheme(): void {
  const light = lightOn();
  document.documentElement.classList.toggle("light", light);
  bridge().setLightTheme?.(light);
}

/** An app from before this cannot come up over the lock screen or start Spotify. */
export const isCurrentApp = (): boolean => typeof bridge().showWhenLocked === "function";

export const setFurigana = (on: boolean): void =>
  localStorage.setItem(FURIGANA_KEY, on ? "on" : "off");

export const setTranslation = (on: boolean): void =>
  saveSettings({ ...loadSettings(), enabled: on });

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

function field(label: string, control: HTMLElement, hint = ""): HTMLElement {
  const wrap = make("label", "field");
  wrap.append(make("span", "", label), control);
  if (hint) wrap.append(make("small", "", hint));
  return wrap;
}

function toggle(label: string, checked: boolean, hint = "") {
  const box = make("input");
  box.type = "checkbox";
  box.checked = checked;
  const wrap = make("label", "toggle");
  const words = make("span", "", label);
  if (hint) words.append(make("small", "", hint));
  wrap.append(words, box);
  return { wrap, box };
}

function select(options: [string, string][], value: string): HTMLSelectElement {
  const element = make("select");
  for (const [optionValue, text] of options) {
    const option = make("option", "", text);
    option.value = optionValue;
    element.append(option);
  }
  element.value = value;
  return element;
}

function input(type: string): HTMLInputElement {
  const element = make("input");
  element.type = type;
  element.autocomplete = "off";
  element.autocapitalize = "off";
  element.spellcheck = false;
  return element;
}

/** The settings, as the contents of a sheet. */
export function settingsScreen(
  saved: () => void,
  close: () => void,
  exceptions: () => void,
  /** Drops what is stored for the song on screen; absent when there is none. */
  forgetSong?: () => void
): HTMLElement[] {
  const settings = loadSettings();
  const furigana = toggle("후리가나", furiganaOn(), "일본어 가사의 한자 위에 읽기를 붙입니다.");
  const translation = toggle("가사 번역", settings.enabled, "가사 줄 아래에 번역을 붙입니다.");
  const target = select(LANGUAGES, settings.target);
  const provider = select(PROVIDERS, settings.provider);
  const model = input("text");
  const key = input("password");
  const revision = toggle("2차 교정", settings.revision, "1차 번역을 한 번 더 손봅니다. 요청이 하나 늘어납니다.");
  const aiReadings = toggle(
    "AI 후리가나 보정",
    settings.aiReadings,
    "일본어 곡마다 요청이 하나 늘어납니다. 노래에서 부르는 읽기로 바꿉니다. 고정 읽기 규칙이 우선합니다."
  );
  const overLock = toggle(
    "잠금 화면에서도 보기",
    overLockOn(),
    "앱을 켠 채 화면을 껐다 켜면 잠금 해제 없이 가사가 보입니다. 잠금 상태에서는 설정과 읽기 수정을 쓸 수 없습니다."
  );
  const theme = select(
    [
      ["dark", "다크 모드"],
      ["light", "라이트 모드"],
    ],
    lightOn() ? "light" : "dark"
  );
  // Which of the two shows follows what the app is allowed, which can change while this is open.
  const comeBack = make("div", "come-back");
  comeBack.append(
    button("닫아도 다시 보이게 허용", () => bridge().openOverlaySettings?.(), "wide ask"),
    make(
      "p",
      "hint ask",
      "잠금 화면에서 뒤로 가기나 홈으로 닫은 뒤 화면을 다시 켜도 가사를 보려면 필요합니다. 「다른 앱 위에 표시」를 허용하면 되고, 다른 앱 위에 그리지는 않습니다."
    ),
    make("p", "hint granted", "잠금 화면에서 닫아도, 잠금을 풀기 전까지는 다시 보입니다.")
  );
  const height = input("range");
  height.min = String(HEIGHT.min);
  height.max = String(HEIGHT.max);
  height.value = String(lineHeightSetting());
  const heightLabel = make("span");
  const showHeight = () => (heightLabel.textContent = `현재 가사 높이: ${height.value}%`);
  height.addEventListener("input", showHeight);
  showHeight();
  const heightField = make("label", "field");
  heightField.append(heightLabel, height, make("small", "", "원문 가사의 첫 줄이 놓이는 높이입니다. 맨 아래가 0%, 맨 위가 100%입니다."));

  const prompt = make("textarea");
  prompt.rows = 3;
  prompt.value = settings.prompt;

  const llmFields = [
    field("모델", model, "비워 두면 회색으로 보이는 기본 모델을 씁니다."),
    field("API 키", key, "이 휴대폰의 앱 저장소에 암호화 없이 저장됩니다."),
    revision.wrap,
    aiReadings.wrap,
    field("추가 지침", prompt, "번역에 쓰며, 기본 규칙 뒤에 덧붙입니다."),
  ];

  // Each provider keeps its own model and key while the screen is open.
  let shown: Provider = settings.provider;
  const keep = () => {
    if (shown === "google") return;
    settings.models[shown] = model.value.trim();
    settings.keys[shown] = key.value.trim();
  };
  const show = () => {
    shown = provider.value as Provider;
    llmFields.forEach((element) => (element.hidden = shown === "google"));
    if (shown === "google") return;
    model.value = settings.models[shown as LlmProvider] ?? "";
    model.placeholder = DEFAULT_MODEL[shown as LlmProvider];
    key.value = settings.keys[shown as LlmProvider] ?? "";
  };
  provider.addEventListener("change", () => {
    keep();
    show();
  });
  show();

  const status = make("p", "status");
  const save = () => {
    keep();
    setFurigana(furigana.box.checked);
    localStorage.setItem(HEIGHT_KEY, height.value);
    localStorage.setItem(LOCK_KEY, overLock.box.checked ? "on" : "off");
    bridge().showWhenLocked?.(overLock.box.checked);
    localStorage.setItem(THEME_KEY, theme.value);
    applyTheme();
    saveSettings({
      ...settings,
      enabled: translation.box.checked,
      target: target.value,
      provider: provider.value as Provider,
      revision: revision.box.checked,
      aiReadings: aiReadings.box.checked,
      prompt: prompt.value,
    });
    saved();
    close();
  };

  const form = make("div", "form");
  form.append(
    field("화면 테마", theme),
    heightField,
    ...(isCurrentApp() ? [overLock.wrap] : []),
    ...(typeof bridge().openOverlaySettings === "function" ? [comeBack] : []),
    furigana.wrap,
    translation.wrap,
    field("번역 언어", target),
    field("번역 엔진", provider),
    ...llmFields,
    button("읽기 예외 목록", exceptions, "wide"),
    ...(forgetSong
      ? [
          button(
            "지금 곡 캐시만 지우기",
            () => {
              forgetSong();
              status.textContent = "이 곡에 저장해 둔 번역과 AI 읽기를 지웠습니다.";
            },
            "wide"
          ),
        ]
      : []),
    button(
      "번역 캐시 지우기",
      () => {
        clearTranslationCache();
        status.textContent = "저장해 둔 번역과 AI 읽기를 지웠습니다.";
      },
      "wide"
    ),
    status
  );
  const actions = make("div", "actions");
  actions.append(button("닫기", close, "wide"), button("저장", save, "wide primary"));
  return [make("h2", "", "설정"), form, actions];
}
