import furiganaCss from "../../src/css/Lyrics/Furigana.css";
import { attachEditing, openExceptions } from "./editor.ts";
import { processFurigana, prune, reloadReadings, setFurigana } from "./furigana.ts";
import { watchKorean } from "./korean.ts";
import { addStyles, forEachDocument, onDocument, onLine, watchDocument } from "./lines.ts";
import { openTranslationSettings } from "./panel.ts";
import { loadSettings, saveSettings } from "./settings.ts";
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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
  while (
    !(window as any).Spicetify?.LocalStorage ||
    !Spicetify.Menu?.Item ||
    !Spicetify.PopupModal ||
    !document.body
  ) {
    await sleep(300);
  }

  const furigana = Spicetify.LocalStorage.get(FURIGANA_KEY) !== "off";
  if (!furigana) setFurigana(false);
  addStyles(furiganaCss as unknown as string);
  addStyles(TRANSLATION_CSS);
  addStyles(NO_BLUR_CSS);
  let noBlur = Spicetify.LocalStorage.get(NO_BLUR_KEY) === "on";
  const applyBlur = (target: Document) =>
    target.documentElement.classList.toggle(NO_BLUR_CLASS, noBlur);
  onDocument(applyBlur);
  onLine(processFurigana);
  onLine(processTranslation);
  onDocument(attachEditing);
  watchDocument(document);

  // Popup lyrics live in a window of their own.
  const popup = (window as any).documentPictureInPicture;
  popup?.addEventListener("enter", (event: any) => watchDocument(event.window.document));
  if (popup?.window) watchDocument(popup.window.document);

  if (localStorage.getItem("SpicyLyrics-language") !== "en") watchKorean(document);

  new Spicetify.Menu.Item("후리가나", furigana, (item) => {
    const next = !item.isEnabled;
    item.setState(next);
    Spicetify.LocalStorage.set(FURIGANA_KEY, next ? "on" : "off");
    prune();
    setFurigana(next);
  }).register();

  new Spicetify.Menu.Item("가사 줄 흐림 끄기", noBlur, (item) => {
    noBlur = !item.isEnabled;
    item.setState(noBlur);
    Spicetify.LocalStorage.set(NO_BLUR_KEY, noBlur ? "on" : "off");
    forEachDocument(applyBlur);
  }).register();

  new Spicetify.Menu.Item("후리가나 읽기 예외", false, () => {
    openExceptions(document);
  }).register();

  new Spicetify.Menu.Item("가사 번역", loadSettings().enabled, (item) => {
    const next = !item.isEnabled;
    item.setState(next);
    saveSettings({ ...loadSettings(), enabled: next });
    reloadTranslations();
  }).register();

  new Spicetify.Menu.Item("번역·후리가나 설정", false, () => {
    openTranslationSettings(() => {
      reloadTranslations();
      reloadReadings();
    });
  }).register();
}

main();
