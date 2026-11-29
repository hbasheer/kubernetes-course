import { describe, expect, test } from "vitest";
import { checkFlag, sha256Hex } from "../src/flags.js";

const HASH_X = "80c2c5c5b604ade34a67cc82c374dba2d0731cf7c4bd7b236b79d7cedfbb3639";
const HASH_A = "07095784ef9d47b36ee7c13e6d2ef874d79bd19cc199c6284467d357ae8b2dbd";

const lesson = { lab: { flags: [{ id: "a", hash: HASH_A }, { id: "x", hash: HASH_X }] } };

describe("flags", () => {
  test("sha256Hex matches a known digest", async () => {
    expect(await sha256Hex("FLAG{x}")).toBe(HASH_X);
  });
  test("checkFlag trims and returns the matching id", async () => {
    expect(await checkFlag(lesson, "  FLAG{a}\n")).toBe("a");
    expect(await checkFlag(lesson, "FLAG{x}")).toBe("x");
  });
  test("checkFlag is case-sensitive", async () => {
    expect(await checkFlag(lesson, "flag{a}")).toBeNull();
  });
  test("checkFlag rejects empty and wrong input", async () => {
    expect(await checkFlag(lesson, "")).toBeNull();
    expect(await checkFlag(lesson, "FLAG{nope}")).toBeNull();
  });
});
