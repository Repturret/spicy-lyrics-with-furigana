// Installed once in place of spicy-furigana.js: runs the latest published add-on each time Spotify
// starts, and the last one that ran when it cannot be downloaded or does not start.
(async () => {
  const SOURCE =
    "https://raw.githubusercontent.com/Repturret/spicy-lyrics-with-furigana/main/addon/spicy-furigana.js";
  const STORE = "SpicyFurigana_Code";
  const TIMEOUT_MS = 8000;

  // Code with a syntax error, or that throws as it loads, returns false rather than half starting.
  const run = (code) => {
    try {
      (0, eval)(code);
      return true;
    } catch (error) {
      console.error("[spicy-furigana] the add-on did not start", error);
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
    console.warn("[spicy-furigana] could not download the add-on", error);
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
  window.Spicetify.showNotification("후리가나·번역 확장을 불러오지 못했습니다. 인터넷을 확인하고 Spotify를 다시 켜 주세요.", true);
})();
