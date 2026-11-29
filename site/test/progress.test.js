import { beforeEach, describe, expect, test } from "vitest";
import {
  isLessonComplete,
  loadProgress,
  markFlagSolved,
  markStepSeen,
  saveProgress,
  toggleChecked,
} from "../src/progress.js";

const empty = { version: 1, lessons: {} };
const memoryStorage = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
};
let storage;

beforeEach(() => {
  storage = memoryStorage();
});

const lab = (ids) => ({
  id: "l",
  kind: "lab",
  lab: { flags: ids.map((id) => ({ id })) },
});

describe("storage", () => {
  test("missing key gives empty progress", () => {
    expect(loadProgress(storage)).toEqual(empty);
  });
  test("corrupt JSON resets to empty", () => {
    storage.setItem("k8sc-progress", "{not json");
    expect(loadProgress(storage)).toEqual(empty);
  });
  test("wrong version resets to empty", () => {
    storage.setItem("k8sc-progress", JSON.stringify({ version: 0, lessons: { a: {} } }));
    expect(loadProgress(storage)).toEqual(empty);
  });
  test("save then load round-trips", () => {
    const p = markFlagSolved(empty, "l", "a");
    saveProgress(storage, p);
    expect(loadProgress(storage)).toEqual(p);
  });
});

describe("updates", () => {
  test("markStepSeen records a step once and does not mutate input", () => {
    const p1 = markStepSeen(empty, "l", 2);
    const p2 = markStepSeen(p1, "l", 2);
    expect(p2.lessons.l.seenSteps).toEqual([2]);
    expect(empty).toEqual({ version: 1, lessons: {} });
    expect(p1).not.toBe(p2);
  });
  test("markFlagSolved is idempotent", () => {
    const p = markFlagSolved(markFlagSolved(empty, "l", "a"), "l", "a");
    expect(p.lessons.l.solvedFlags).toHaveLength(1);
  });
  test("toggleChecked checks then unchecks", () => {
    const on = toggleChecked(empty, "l", "c1");
    expect(on.lessons.l.checked).toEqual(["c1"]);
    expect(toggleChecked(on, "l", "c1").lessons.l.checked).toEqual([]);
    expect(on.lessons.l.checked).toEqual(["c1"]);
  });
});

describe("isLessonComplete", () => {
  test("lesson complete only when every flag solved", () => {
    const lesson = lab(["a", "b"]);
    let p = markFlagSolved(empty, "l", "a");
    expect(isLessonComplete(lesson, p)).toBe(false);
    p = markFlagSolved(p, "l", "b");
    expect(isLessonComplete(lesson, p)).toBe(true);
  });
  test("no progress is incomplete", () => {
    expect(isLessonComplete(lab(["a"]), empty)).toBe(false);
  });
  test("exercise complete needs every checklist item", () => {
    const lesson = {
      id: "l",
      kind: "exercise",
      lab: { flags: [{ id: "a" }] },
      checklist: [{ id: "c1" }, { id: "c2" }],
    };
    let p = markFlagSolved(empty, "l", "a");
    p = toggleChecked(p, "l", "c1");
    expect(isLessonComplete(lesson, p)).toBe(false);
    p = toggleChecked(p, "l", "c2");
    expect(isLessonComplete(lesson, p)).toBe(true);
  });
});
