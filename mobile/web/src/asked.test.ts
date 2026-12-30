import { expect, test } from "bun:test";
import { asked } from "./asked.ts";

test("shows what was asked for before the player has caught up", () => {
  const play = asked();
  expect(play.show(false, 0)).toBe(false);
  play.ask(true, 100);
  expect(play.show(false, 110)).toBe(true);
  expect(play.show(false, 900)).toBe(true);
});

test("follows the player again once it agrees", () => {
  const play = asked();
  play.ask(true, 0);
  expect(play.show(true, 700)).toBe(true);
  // paused from somewhere else afterwards
  expect(play.show(false, 800)).toBe(false);
});

test("goes back when the player never does it", () => {
  const play = asked();
  play.ask(true, 0);
  expect(play.show(false, 2900)).toBe(true);
  expect(play.show(false, 3000)).toBe(false);
});

test("a second press is not undone by the first one's answer arriving", () => {
  const play = asked();
  play.ask(true, 0);
  play.ask(false, 100);
  expect(play.show(false, 150)).toBe(false);
  // the first press takes effect before the second does
  expect(play.show(true, 300)).toBe(false);
  expect(play.show(false, 700)).toBe(false);
});
