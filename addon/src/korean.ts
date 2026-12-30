import { KO } from "../../src/utils/i18nKo.ts";
import { KO_EXTRA } from "./strings.ts";

/** Shows the extension's settings and button tooltips in Korean by replacing their text. */

const TABLE: Record<string, string> = { ...KO, ...KO_EXTRA };
// The settings panel, its dialogs, and tooltips (which are attached to the body).
const SCOPES = ".sl-sp, .sl-modal, [data-tippy-root]";
const ATTRIBUTES = ["aria-label", "title", "placeholder"];

const has = (key: string): boolean => Object.prototype.hasOwnProperty.call(TABLE, key);

const TEMPLATES = Object.keys(TABLE)
  .filter((key) => /\{\w+\}/.test(key))
  .map((key) => {
    const names = [...key.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
    const pattern = key.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\w+\}/g, "(.+?)");
    return { pattern: new RegExp(`^${pattern}$`), names, translation: TABLE[key] };
  });

/** The Korean for a piece of interface text, keeping the spaces around it. */
export function translate(text: string): string | undefined {
  const core = text.trim();
  if (!core) return undefined;
  let found: string | undefined;
  if (has(core)) {
    found = TABLE[core];
  } else {
    for (const { pattern, names, translation } of TEMPLATES) {
      const match = core.match(pattern);
      if (!match) continue;
      found = translation.replace(/\{(\w+)\}/g, (whole, name: string) => {
        const value = match[names.indexOf(name) + 1];
        return value === undefined ? whole : (translate(value) ?? value);
      });
      break;
    }
  }
  return found === undefined || found === core ? undefined : text.replace(core, () => found);
}

function translateText(node: Text): void {
  const next = translate(node.data);
  if (next !== undefined) node.data = next;
}

function translateAttributes(element: Element): void {
  for (const name of ATTRIBUTES) {
    const value = element.getAttribute(name);
    const next = value === null ? undefined : translate(value);
    if (next !== undefined) element.setAttribute(name, next);
  }
}

function translateTree(root: Element): void {
  translateAttributes(root);
  root.querySelectorAll("*").forEach(translateAttributes);
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) translateText(node as Text);
}

function visit(node: Node): void {
  const element = node.nodeType === 1 ? (node as Element) : node.parentElement;
  if (!element) return;
  if (element.closest(SCOPES)) {
    if (node.nodeType === 1) translateTree(element);
    else if (node.nodeType === 3) translateText(node as Text);
  } else if (node.nodeType === 1) {
    element.querySelectorAll(SCOPES).forEach(translateTree);
  }
}

/** Returns how to stop. Text already replaced stays as it is. */
export function watchKorean(document: Document): () => void {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") mutation.addedNodes.forEach(visit);
      else if (mutation.type === "characterData") visit(mutation.target);
      else if ((mutation.target as Element).closest(SCOPES)) {
        translateAttributes(mutation.target as Element);
      }
    }
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRIBUTES,
  });
  visit(document.body);
  return () => observer.disconnect();
}
