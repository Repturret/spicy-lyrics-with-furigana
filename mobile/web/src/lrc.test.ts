import { expect, test } from "bun:test";
import { parsePlain, parseSynced } from "./lrc.ts";

test("reads timed lines in order, keeping the gaps and dropping metadata", () => {
  const lrc = "[ar:someone]\n[00:15.00]\n[00:12.34] 君を待つ \n[01:02.5][00:20.000]くり返し";
  expect(parseSynced(lrc)).toEqual([
    { start: 12340, text: "君を待つ" },
    { start: 15000, text: "" },
    { start: 20000, text: "くり返し" },
    { start: 62500, text: "くり返し" },
  ]);
});

test("untimed lyrics have no start", () => {
  expect(parsePlain("a\n\nb\n")).toEqual([
    { start: undefined, text: "a" },
    { start: undefined, text: "" },
    { start: undefined, text: "b" },
  ]);
});
