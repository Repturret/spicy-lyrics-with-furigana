// The extension has moved to https://github.com/Repturret/lyrics-furigana. Loaders installed with this
// address run this file, which fetches it from there and keeps the last one that ran for when it cannot.
// It follows main, not release: these installs try changes before they are released.
(async () => {
  const SOURCE =
    "https://raw.githubusercontent.com/Repturret/lyrics-furigana/main/lyrics-furigana.js";
  const STORE = "SpicyFurigana_Code";
  const TIMEOUT_MS = 8000;

  // Code with a syntax error, or that throws as it loads, returns false rather than half starting.
  const run = (code) => {
    try {
      (0, eval)(code);
      return true;
    } catch (error) {
      console.error("[lyrics-furigana] the add-on did not start", error);
      return false;
    }
  };

  const stored = async () => {
    try {
      return await (await (await caches.open(STORE)).match(SOURCE))?.text();
    } catch {
      return undefined;
    }
  };

  let latest;
  try {
    const response = await fetch(SOURCE, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) latest = await response.text();
  } catch (error) {
    console.warn("[lyrics-furigana] could not download the add-on", error);
  }

  if (latest && run(latest)) {
    try {
      await (await caches.open(STORE)).put(SOURCE, new Response(latest));
    } catch {
      // Without a stored copy, a start while offline has no add-on. Nothing else is lost.
    }
    return;
  }

  const last = await stored();
  if (last && run(last)) return;

  while (!window.Spicetify?.showNotification) {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  // The add-on's chosen language, else Spotify's. The add-on is not here to say it itself.
  const chosen = window.Spicetify.LocalStorage?.get("SpicyFurigana:language");
  const spotify = chosen && chosen !== "auto" ? chosen : window.Spicetify.Locale?.getLocale?.();
  const language = String(spotify || navigator.language).slice(0, 2);
  const failed = {
    ko: "Lyrics Furigana 확장을 불러오지 못했습니다. 인터넷을 확인하고 Spotify를 다시 켜 주세요.",
    ja: "Lyrics Furigana拡張機能を読み込めませんでした。インターネット接続を確認して、Spotifyを再起動してください。",
    en: "Could not load Lyrics Furigana. Check your connection and restart Spotify.",
  };
  window.Spicetify.showNotification(failed[language] ?? failed.en, true);
})();
