import { expect, test } from "bun:test";
import { currentIndex } from "./follow.ts";

const lines = [
  { start: 1000, text: "a" },
  { start: 2000, text: "b" },
  { start: 3000, text: "c" },
];

test("the line being sung is the last one that has begun", () => {
  expect(currentIndex(lines, 500)).toBe(-1);
  expect(currentIndex(lines, 1000)).toBe(0);
  expect(currentIndex(lines, 2999)).toBe(1);
  expect(currentIndex(lines, 99_000)).toBe(2);
});

test("untimed lyrics have no current line", () => {
  expect(currentIndex([{ start: undefined, text: "a" }], 5000)).toBe(-1);
});
