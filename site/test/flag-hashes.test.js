import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { lessons } from "../src/lessons/index.js";

const labsDir = resolve(process.cwd(), "labs") + "/";
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

describe("lesson flag hashes match lab flags", () => {
  const labLessons = lessons.filter((l) => l.lab);
  if (labLessons.length === 0) test.skip("no lesson has a lab yet", () => {});
  for (const lesson of labLessons) {
    test(lesson.id, () => {
      const file = `${labsDir}${lesson.id}/flags.json`;
      expect(existsSync(file)).toBe(true);
      const plain = JSON.parse(readFileSync(file, "utf8"));
      expect(Object.keys(plain).sort()).toEqual(lesson.lab.flags.map((f) => f.id).sort());
      for (const flag of lesson.lab.flags) expect(sha256(plain[flag.id])).toBe(flag.hash);
    });
  }
});
