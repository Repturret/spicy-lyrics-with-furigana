import { prune, setFurigana, watchDocument } from "./furigana.ts";
import { watchKorean } from "./korean.ts";

const ENABLED_KEY = "SpicyFurigana:enabled";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
  while (!(window as any).Spicetify?.LocalStorage || !Spicetify.Menu?.Item || !document.body) {
    await sleep(300);
  }

  const enabled = Spicetify.LocalStorage.get(ENABLED_KEY) !== "off";
  if (!enabled) setFurigana(false);
  watchDocument(document);

  // Popup lyrics live in a window of their own.
  const popup = (window as any).documentPictureInPicture;
  popup?.addEventListener("enter", (event: any) => watchDocument(event.window.document));
  if (popup?.window) watchDocument(popup.window.document);

  if (localStorage.getItem("SpicyLyrics-language") !== "en") watchKorean(document);

  new Spicetify.Menu.Item("후리가나", enabled, (item) => {
    const next = !item.isEnabled;
    item.setState(next);
    Spicetify.LocalStorage.set(ENABLED_KEY, next ? "on" : "off");
    prune();
    setFurigana(next);
  }).register();
}

main();
