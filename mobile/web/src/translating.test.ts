import { expect, test } from "bun:test";
import { toTranslate } from "./translating.ts";

test("asks once for each line that needs translating", () => {
  const lines = ["君を待つ", "", "♪", "君を待つ", "이미 한글", "123"];
  expect(toTranslate(lines, "ko")).toEqual({
    batch: ["君を待つ", "123"],
    context: ["이미 한글"],
  });
});
