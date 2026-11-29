import { describe, expect, test } from "vitest";
import { lessons } from "../src/lessons/index.js";
import { validateLesson } from "../src/lesson-schema.js";

describe("lesson registry", () => {
  test("every lesson is valid", () => {
    for (const l of lessons) expect(validateLesson(l)).toEqual([]);
  });
  test("ids are unique", () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  });
  test("ordered by number", () => {
    const numbers = lessons.map((l) => l.number);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  });
});
