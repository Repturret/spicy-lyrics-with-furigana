import furiganaCss from "../../src/css/Lyrics/Furigana.css";
import { attachEditing } from "./editor.ts";
import { processFurigana, prune, reloadReadings, setFurigana } from "./furigana.ts";
import { language, t } from "./i18n.ts";
import { watchKorean } from "./korean.ts";
import { addStyles, forEachDocument, onDocument, onLine, watchDocument } from "./lines.ts";
import { openManager, type Tab, type Toggle } from "./manager.ts";
import { loadSettings, saveSettings, setDefaultTarget } from "./settings.ts";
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
  // Spotify's language is filled in a moment after the rest. Not waited for long.
  for (let tries = 0; tries < 20 && !Spicetify.Locale?.getLocale?.(); tries++) await sleep(250);
  setDefaultTarget(language());
  // The translation settings were read before the default was known.
  reloadTranslations();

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
      label: "furigana.label",
      hint: "furigana.hint",
      get: () => furigana,
      set: (on) => {
        furigana = on;
        Spicetify.LocalStorage.set(FURIGANA_KEY, on ? "on" : "off");
        prune();
        setFurigana(on);
      },
    },
    {
      label: "translate.label",
      hint: "translate.hint",
      get: () => loadSettings().enabled,
      set: (on) => {
        saveSettings({ ...loadSettings(), enabled: on });
        reloadTranslations();
      },
    },
    {
      label: "blur.label",
      hint: "blur.hint",
      get: () => noBlur,
      set: (on) => {
        noBlur = on;
        Spicetify.LocalStorage.set(NO_BLUR_KEY, on ? "on" : "off");
        forEachDocument(applyBlur);
      },
    },
  ];
  // Spicy Lyrics' own screens are put in Korean only when that is the language, and not when Spicy
  // Lyrics itself was told to stay in English.
  let stopKorean: (() => void) | undefined;
  const applyKorean = () => {
    const wanted = language() === "ko" && localStorage.getItem("SpicyLyrics-language") !== "en";
    if (wanted) stopKorean ??= watchKorean(document);
    else {
      stopKorean?.();
      stopKorean = undefined;
    }
  };

  // One entry in the profile menu; everything else is inside the window it opens.
  const entry = new Spicetify.Menu.Item(t("app.title"), false, () => open(document));
  function open(target: Document, tab: Tab = "general"): void {
    openManager(target, tab, {
      toggles,
      onTranslationSaved: () => {
        reloadTranslations();
        reloadReadings();
      },
      onLanguage: () => {
        const before = loadSettings().target;
        setDefaultTarget(language());
        // The label is what the item draws as its children; the declared setName does not exist.
        (entry as unknown as { children: string }).children = t("app.title");
        applyKorean();
        if (loadSettings().target !== before) reloadTranslations();
      },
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

  applyKorean();
  entry.register();
}

main();
