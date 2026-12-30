import furiganaCss from "../../src/css/Lyrics/Furigana.css";
import { attachEditing } from "./editor.ts";
import { processFurigana, prune, reloadReadings, setFurigana } from "./furigana.ts";
import { watchKorean } from "./korean.ts";
import { addStyles, forEachDocument, onDocument, onLine, watchDocument } from "./lines.ts";
import { openManager, type Tab, type Toggle } from "./manager.ts";
import { loadSettings, saveSettings } from "./settings.ts";
import { watchTiming } from "./timing.ts";
import { processTranslation, reloadTranslations, TRANSLATION_CSS } from "./translation.ts";

const FURIGANA_KEY = "SpicyFurigana:enabled";
const NO_BLUR_KEY = "SpicyFurigana:noLineBlur";

// Lines away from the sung one are blurred by a variable set on each line; this holds it at zero.
const NO_BLUR_CLASS = "SL_NoLineBlur";
const NO_BLUR_CSS = `
html.${NO_BLUR_CLASS} #SpicyLyricsPage .LyricsContainer .LyricsContent .line {
  --BlurAmount: 0px !important;
}
`;

// Background vocals are small and on screen only briefly, so they are drawn brighter than usual.
// The two renderers dim lines by different variables.
const BACKGROUND_VOCAL_CSS = `
#SpicyLyricsPage.SpicyRenderer:not(.BloomRenderer) .LyricsContainer .LyricsContent .line.bg-line {
  --Vocal-NotSung-opacity: 0.85;
  --Vocal-Sung-opacity: 0.75;
}
#SpicyLyricsPage.SpicyRenderer:not(.BloomRenderer) .LyricsContainer .LyricsContent .line.bg-line .word,
#SpicyLyricsPage.SpicyRenderer:not(.BloomRenderer) .LyricsContainer .LyricsContent .line.bg-line .letterGroup .letter {
  --gradient-alpha: 0.9;
  --gradient-alpha-end: 0.6;
}
#SpicyLyricsPage.SpicyRenderer.BloomRenderer .LyricsContainer .LyricsContent .line.bg-line.bg-line {
  --SLR_Lit: 0.85;
  --SLR_Unlit: 0.55;
}
`;

// Every line at the heaviest weight: the lyrics draw untimed ones and background vocals lighter.
// The selectors are long enough to outrank those rules.
const BOLD_LINE =
  "#SpicyLyricsPage.SpicyRenderer .LyricsContainer .LyricsContent .SpicyLyricsScrollContainer[data-lyrics-type] .line.line";
const BOLD_CSS = `
${BOLD_LINE},
${BOLD_LINE} :is(.word, .letterGroup, .letter) {
  font-weight: 700 !important;
}
`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
  while (
    !(window as any).Spicetify?.LocalStorage ||
    !Spicetify.Menu?.Item ||
    !document.body
  ) {
    await sleep(300);
  }

  let furigana = Spicetify.LocalStorage.get(FURIGANA_KEY) !== "off";
  if (!furigana) setFurigana(false);
  addStyles(furiganaCss as unknown as string);
  addStyles(TRANSLATION_CSS);
  addStyles(NO_BLUR_CSS);
  addStyles(BACKGROUND_VOCAL_CSS);
  addStyles(BOLD_CSS);
  let noBlur = Spicetify.LocalStorage.get(NO_BLUR_KEY) === "on";
  const applyBlur = (target: Document) =>
    target.documentElement.classList.toggle(NO_BLUR_CLASS, noBlur);
  onDocument(applyBlur);

  const toggles: Toggle[] = [
    {
      label: "후리가나",
      hint: "일본어 가사의 한자 위에 읽기를 붙입니다.",
      get: () => furigana,
      set: (on) => {
        furigana = on;
        Spicetify.LocalStorage.set(FURIGANA_KEY, on ? "on" : "off");
        prune();
        setFurigana(on);
      },
    },
    {
      label: "가사 번역",
      hint: "가사 줄 아래에 번역을 붙입니다. 언어와 엔진은 「번역」 탭에서 고릅니다.",
      get: () => loadSettings().enabled,
      set: (on) => {
        saveSettings({ ...loadSettings(), enabled: on });
        reloadTranslations();
      },
    },
    {
      label: "가사 줄 흐림 끄기",
      hint: "부르지 않는 줄도 선명하게 보여 줍니다.",
      get: () => noBlur,
      set: (on) => {
        noBlur = on;
        Spicetify.LocalStorage.set(NO_BLUR_KEY, on ? "on" : "off");
        forEachDocument(applyBlur);
      },
    },
  ];
  function open(target: Document, tab: Tab = "general"): void {
    openManager(target, tab, toggles, () => {
      reloadTranslations();
      reloadReadings();
    });
  }

  onLine(processFurigana);
  onLine(processTranslation);
  onDocument((target) => attachEditing(target, (from) => open(from, "exceptions")));
  watchDocument(document);
  watchTiming();

  // Popup lyrics live in a window of their own.
  const popup = (window as any).documentPictureInPicture;
  popup?.addEventListener("enter", (event: any) => watchDocument(event.window.document));
  if (popup?.window) watchDocument(popup.window.document);

  if (localStorage.getItem("SpicyLyrics-language") !== "en") watchKorean(document);

  // One entry in the profile menu; everything else is inside the window it opens.
  new Spicetify.Menu.Item("후리가나·번역", false, () => open(document)).register();

}

main();
