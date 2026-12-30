import { expect, test } from "bun:test";
import { currentIndex, scrollTarget, usualHeight } from "./follow.ts";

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

test("the current line sits a line and a half above the middle", () => {
  // Middle of a 700 view is 350; 1.5 lines of 90 above it is 215.
  expect(scrollTarget(500, 90, 700, 90)).toBe(500 + 45 - 215);
});

test("the first lines stay at the top until the song reaches that place", () => {
  expect(scrollTarget(12, 90, 700, 90)).toBe(0);
});

test("a very tall line is not pushed off the top", () => {
  expect(scrollTarget(1000, 500, 700, 90)).toBe(1000);
});

test("one line's usual height ignores gaps and long lines", () => {
  expect(usualHeight([90, 30, 94, 180, 90])).toBe(90);
  expect(usualHeight([])).toBe(0);
});
