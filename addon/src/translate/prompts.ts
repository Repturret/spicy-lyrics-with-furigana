/** The user's own instructions, appended after the built-in rules. */
function customInstructions(customPrompt?: string): string {
  const extra = (customPrompt ?? "").trim();
  if (!extra) return "";
  return `\n\nAdditional instructions from the user (follow them unless they conflict with the output format above):\n${extra}`;
}

/**
 * Songs often drop a few lines in another language into a mostly Japanese or Korean song. Left to
 * itself the model translates those lines in whatever register it happens to pick, which then reads
 * like a different singer. The song's main language sets the voice; the other lines follow it.
 */
const MIXED_LANGUAGE_RULE =
  "If the song mixes languages (for example a few English lines inside a mostly Japanese or Korean song), " +
  "the song's main language sets its voice: translate the lines in any other language with the same speech " +
  "level, tone, diction and style you use for the main-language lines, so the whole song reads as one singer. ";

/**
 * Korean lyrics are written in plain speech, not 요-style. Models satisfy "no 요" by chopping the 요 off
 * (뭔가요 -> 뭔가), which reads as a cut-off line; the rule therefore names the whole ending to use.
 */
const KOREAN_PLAIN_RULE =
  "When the target language is Korean, never use the polite 요-style or formal -ㅂ니다 style (no 인가요?, " +
  "해요, 했어요, 합니다, 입니까?), even where the source line is polite (です/ます): write plain, unceremonious " +
  "speech (반말). But never get there by deleting the 요 and leaving the rest: 뭔가요 is NOT 뭔가, and 인가요 is NOT " +
  "인가 - a line must never sound cut off. Replace the whole ending with a complete plain one: 뭔가요? -> 뭐야? / " +
  "뭐니?, 인가요? -> 이야? / 인 거야?, 이에요 -> 이야, 해요 -> 해, 했어요 -> 했어, 합니다 -> 해. " +
  "Every output line must end on a complete word and a complete ending. ";

/**
 * Models translating lyrics like to "improve" them: a plain noun becomes a more poetic one, an image
 * the line never had gets added. Only the voice should be adapted to a song; what is said must not.
 */
const FIDELITY_RULE =
  "Stay faithful to what each line says: never add meaning, imagery, details or interpretation that is not in " +
  "the line, and never embellish or explain it. Keep nouns as they are - use their plain, direct equivalent " +
  "(or keep the word as is when it is a name, a loanword, or already common in the target language) instead of " +
  "swapping in something more poetic. Translate every word of the line: never drop a word, and never swap it " +
  "for a different word you made up. When a slang term or suffix is unfamiliar, give its literal dictionary " +
  "sense (for example 界隈 is the circle, scene or crowd of people around something, as in 最低界隈) rather " +
  "than guessing something else. Write the translation in the target language's own script and vocabulary: " +
  "never leave source-language kanji, Hanja or kana in it (圏外 becomes 권외 in Korean, not 圏外), except for " +
  "names and titles that are conventionally left as they are. Only use words that really exist in the target " +
  "language: never coin a word, and never blend or mangle characters into one that is not an established word " +
  "(連鎖 is 연쇄 in Korean, never something like 연사). When the source word is Sino-vocabulary (a kanji " +
  "compound) that the target language also uses as an ordinary word, carry it over as that same word, in the " +
  "target language's own pronunciation, instead of paraphrasing it or guessing a different word. " +
  KOREAN_PLAIN_RULE +
  "Only the tone is yours to adapt: make it sound " +
  "like song lyrics, with natural spoken, lyrical phrasing, without changing what is being said. ";

/**
 * The rule models break most: a translation that still carries source-language words. Stated up front
 * and in capitals in both passes, rather than as one clause buried in the fidelity rule.
 */
const NO_SOURCE_LANGUAGE_RULE =
  "MOST IMPORTANT RULE: THE OUTPUT MUST CONTAIN NO SOURCE-LANGUAGE TEXT. Every word of every output line must be " +
  "in the target language, written in the target language's own script. NEVER leave any word, kanji, Hanja, " +
  "kana, romaji or phrase of the source language in a translation, not even one word, not even a name or a " +
  "loanword written in the source script - translate it, or write it in the target language's own spelling " +
  "(圏外 becomes 권외 in Korean; カタカナ words become the target language's spelling of that word). A line " +
  "that still contains source-language text is WRONG and will be thrown away. Never output placeholder tokens " +
  "such as DONT_USE, N/A or UNKNOWN either; every line gets a real translation. ";

const CONTEXT_RULE =
  'The input may also carry a "context" array: other lines of the same song in its main language, given ' +
  "only so you can hear that voice. Never translate them and never return them. ";

/** Songs can be long; the voice shows within the first few dozen lines. */
const MAX_CONTEXT_LINES = 40;

function trimContext(context: string[]): string[] {
  return context.filter(line => line.trim()).slice(0, MAX_CONTEXT_LINES);
}

export function buildPrompt(
  lines: string[],
  targetLanguage: string,
  sourceLanguage?: string | null,
  customPrompt?: string,
  context: string[] = []
): { system: string; user: string } {
  const ctx = trimContext(context);
  const from = sourceLanguage ? ` from ${sourceLanguage}` : "";
  const system =
    `You translate song lyrics${from} into the target language BCP-47 code "${targetLanguage}". ` +
    NO_SOURCE_LANGUAGE_RULE +
    "Translate for meaning, preserving the emotional register and imagery; " +
    "do not translate idioms word-for-word. Keep proper nouns, names and interjections. " +
    "If a line is already in the target language, or is only punctuation/symbols, return it unchanged. " +
    "Text inside quotation marks or brackets (「」, 『』, “”) is still lyric text and must be translated. " +
    FIDELITY_RULE +
    MIXED_LANGUAGE_RULE +
    (ctx.length > 0 ? CONTEXT_RULE : "") +
    'The input is {"lines": [{"id": 0, "text": "..."}, ...]}. Return ONLY a JSON object of the form ' +
    '{"lines": [{"id": 0, "text": "<translation>"}, ...]} with one entry per input id, using the same ids in the ' +
    "same order. Never merge, split, skip or reorder lines: every id gets the translation of its own text. " +
    "No commentary." +
    customInstructions(customPrompt);
  const user = JSON.stringify({
    lines: lines.map((text, id) => ({ id, text })),
    ...(ctx.length > 0 ? { context: ctx } : {}),
  });
  return { system, user };
}

/**
 * Reads a `{"lines": [{"id", "text"}, ...]}` answer into one slot per input id
 * (null where the model skipped or merged a line). Keying on ids means a model
 * that drops a line costs that line, not the whole song; a truncated response is
 * salvaged entry by entry. A plain string array is still accepted, but only when
 * its length lines up exactly. Returns null when nothing usable came back.
 */
export function parseIndexedLines(raw: string, expected: number): (string | null)[] | null {
  let text = raw.trim();
  // Strip ```json ... ``` fences if the model added them.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  const out: (string | null)[] = new Array(expected).fill(null);
  let found = 0;
  const put = (id: unknown, value: unknown): void => {
    const i = typeof id === "number" ? id : Number(id);
    if (!Number.isInteger(i) || i < 0 || i >= expected || typeof value !== "string") return;
    if (out[i] === null) found++;
    out[i] = value;
  };

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    data = undefined;
  }
  const arr = Array.isArray(data) ? data : (data as { lines?: unknown } | undefined)?.lines;

  if (Array.isArray(arr)) {
    if (arr.length > 0 && arr.every(v => typeof v === "string")) {
      return arr.length === expected ? (arr as string[]) : null;
    }
    for (const item of arr) put((item as { id?: unknown })?.id, (item as { text?: unknown })?.text);
  } else {
    // Truncated or otherwise malformed JSON: pull out every complete entry.
    const entry = /"id"\s*:\s*(\d+)\s*,\s*"text"\s*:\s*("(?:[^"\\]|\\.)*")/g;
    for (const m of text.matchAll(entry)) {
      try {
        put(Number(m[1]), JSON.parse(m[2]));
      } catch {
        /* skip a broken entry */
      }
    }
  }
  return found > 0 ? out : null;
}

export function buildRevisionPrompt(
  sources: string[],
  drafts: string[],
  targetLanguage: string,
  customPrompt?: string,
  context: string[] = []
): { system: string; user: string } {
  const ctx = trimContext(context);
  const system =
    `You are the final editor of translated song lyrics. Each input item has the original line ("source") and a ` +
    `draft translation ("draft") in the language with BCP-47 code "${targetLanguage}". ` +
    NO_SOURCE_LANGUAGE_RULE +
    "A draft that still contains source-language text must be fixed first of all: translate every such word. " +
    "Apart from that, the draft is already a " +
    "faithful translation: your job is only to repair it, not to rewrite it. Compare each draft with its source " +
    "and change it ONLY when it has one of these problems: (1) source-language characters, a placeholder token " +
    "(such as DONT_USE) or a non-word left in the text; (2) a word that does not really exist in the target " +
    "language, or a wrong word for what the source says; (3) meaning that is missing from the draft, or meaning the " +
    "source does not have; (4) stiff written or literary wording where the source line is plain speech. " +
    "Fix a problem with the smallest edit that solves it, keeping the draft's other words, its meaning, imagery " +
    "and roughly its length. A draft with none of these problems must be returned exactly as it is, character for " +
    "character. Never shorten a draft by dropping content, and never summarise or add to it. " +
    "For Korean: never end a phrase or line in a plain written declarative (~이다, ~한다, ~하다, ~했다, ~하였다, ~ㄴ다/~는다), " +
    "and never leave a verb in bare dictionary form to connect phrases - use spoken endings and connective forms " +
    "(~고, ~서, ~며, ~아/어) instead. Use plain casual speech (반말) consistently through the song, " +
    "but vary the specific endings. " +
    KOREAN_PLAIN_RULE +
    "A draft that has been cut off (a missing ending, a dropped 요 that left a stub like 뭔가) must be completed. " +
    FIDELITY_RULE +
    MIXED_LANGUAGE_RULE +
    (ctx.length > 0 ? CONTEXT_RULE : "") +
    "Where the source repeats a grammatical pattern, keep the " +
    "repeated pattern mirrored in the output. Identical source lines must get identical output lines. Do not merge " +
    'or split lines. The input is {"items": [{"id": 0, "source": "...", "draft": "..."}, ...]}. Return ONLY a ' +
    'JSON object of the form {"lines": [{"id": 0, "text": "<revised draft>"}, ...]} with one entry per input id, ' +
    "using the same ids in the same order. No commentary." +
    customInstructions(customPrompt);
  const user = JSON.stringify({
    items: sources.map((source, id) => ({ id, source, draft: drafts[id] })),
    ...(ctx.length > 0 ? { context: ctx } : {}),
  });
  return { system, user };
}
