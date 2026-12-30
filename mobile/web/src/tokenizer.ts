import kuromoji from "kuromoji";
import type { Token } from "../../../lyrics-furigana/src/engine/types.ts";

/** The dictionary ships with the app and is served beside the page. */
const DICTIONARY = "dict";

export type Tokenizer = { tokenize(text: string): Token[] };

let loading: Promise<Tokenizer> | undefined;

export function loadTokenizer(): Promise<Tokenizer> {
  loading ??= new Promise<Tokenizer>((resolve, reject) => {
    kuromoji.builder({ dicPath: DICTIONARY }).build((error: unknown, tokenizer: Tokenizer) => {
      if (error) reject(error);
      else resolve(tokenizer);
    });
  });
  // A failed load is not kept, so the next song can try again.
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
}
