/**
 * Watches for lyric lines appearing on screen, in the main window and in popup lyrics. The list is
 * virtualized, so most of a song's lines only exist once they are scrolled to.
 */

const LINE = "#SpicyLyricsPage .LyricsContent .line:not(.musical-line)";
export const SONG = ".SpicyLyricsScrollContainer";

type Handler = (line: HTMLElement) => void;

const handlers: Handler[] = [];
const documents = new Set<Document>();
let styles = "";
const setups: ((document: Document) => void)[] = [];

export function onLine(handler: Handler): void {
  handlers.push(handler);
}

function scan(node: Element): void {
  const lines = node.matches(LINE)
    ? [node as HTMLElement]
    : [...node.querySelectorAll<HTMLElement>(LINE)];
  for (const line of lines) handlers.forEach((handler) => handler(line));
}

/** Runs for every window watched from now on. Call before watching. */
export function onDocument(setup: (document: Document) => void): void {
  setups.push(setup);
}

export function forEachDocument(action: (document: Document) => void): void {
  documents.forEach(action);
}

/** Runs the handlers over every line on screen again. */
export function rescan(): void {
  documents.forEach((document) => scan(document.body));
}

export function watchDocument(document: Document): void {
  if (documents.has(document)) return;
  documents.add(document);

  const style = document.createElement("style");
  style.textContent = styles;
  document.head.appendChild(style);
  setups.forEach((setup) => setup(document));

  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) scan(node as Element);
      }
    }
    // A closed popup's document is gone with its window.
    for (const seen of documents) if (!seen.defaultView) documents.delete(seen);
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
}

/** Styles added to every watched window. Call before watching. */
export function addStyles(css: string): void {
  styles += css;
}
