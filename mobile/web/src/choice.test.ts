import { expect, test } from "bun:test";
import { loadChoice, saveChoice } from "./choice.ts";

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as Storage;
};

test("remembers the chosen lyrics and sync for each song", () => {
  const storage = memory();
  expect(loadChoice("a", storage)).toEqual({ offsetMs: 0 });
  saveChoice("a", { id: 7, offsetMs: -300 }, storage);
  saveChoice("b", { offsetMs: 100 }, storage);
  expect(loadChoice("a", storage)).toEqual({ id: 7, offsetMs: -300 });
  expect(loadChoice("b", storage)).toEqual({ offsetMs: 100 });
});

test("unreadable storage is an empty one", () => {
  const storage = memory();
  storage.setItem("lyrics:choices", "{oops");
  expect(loadChoice("a", storage)).toEqual({ offsetMs: 0 });
});
