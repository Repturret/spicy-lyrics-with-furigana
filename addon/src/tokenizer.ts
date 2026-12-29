import kuromoji from "kuromoji";
import type { Token } from "../../src/utils/Lyrics/Furigana/types.ts";

const DICTIONARY = "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict";

export type Tokenizer = { tokenize(text: string): Token[] };

let loading: Promise<Tokenizer> | undefined;

/** Loads the dictionary (about 18 MB, cached by the browser) on first use. */
export function loadTokenizer(): Promise<Tokenizer> {
  loading ??= new Promise<Tokenizer>((resolve, reject) => {
    kuromoji.builder({ dicPath: DICTIONARY }).build((error: unknown, tokenizer: Tokenizer) => {
      if (error) reject(error);
      else resolve(tokenizer);
    });
  });
  // A failed load is not kept, so the next line can try again.
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
}
