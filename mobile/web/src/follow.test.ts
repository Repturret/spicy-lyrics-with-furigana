import { expect, test } from "bun:test";
import { clock, currentIndex, heightFrom, scrollTarget } from "./follow.ts";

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

test("the first row of the current line sits at the chosen height, counted from the bottom", () => {
  // 60% up a 700 view is 280 from its top; the row's middle is 40 below the line's top.
  expect(scrollTarget(500, 40, 700, 60)).toBe(500 + 40 - 280);
  expect(scrollTarget(500, 40, 700, 30)).toBe(500 + 40 - 490);
});

test("the first lines stay at the top until the song reaches that place", () => {
  expect(scrollTarget(12, 40, 700, 60)).toBe(0);
});

test("an unset or unusable height is the usual one, and one out of range is pulled in", () => {
  expect(heightFrom(null)).toBe(60);
  expect(heightFrom("abc")).toBe(60);
  expect(heightFrom("45")).toBe(45);
  expect(heightFrom("5")).toBe(20);
  expect(heightFrom("99")).toBe(80);
});

test("times read as minutes and seconds", () => {
  expect(clock(0)).toBe("0:00");
  expect(clock(65_900)).toBe("1:05");
  expect(clock(600_000)).toBe("10:00");
});
