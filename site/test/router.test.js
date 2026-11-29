import { describe, expect, test } from "vitest";
import { parseRoute } from "../src/router.js";

describe("parseRoute", () => {
  test("empty and root hashes are home", () => {
    expect(parseRoute("")).toEqual({ name: "home" });
    expect(parseRoute("#/")).toEqual({ name: "home" });
  });
  test("lesson route carries the id", () => {
    expect(parseRoute("#/lesson/02-sqli")).toEqual({ name: "lesson", id: "02-sqli" });
  });
  test("unknown routes are not found", () => {
    expect(parseRoute("#/wat")).toEqual({ name: "not-found" });
    expect(parseRoute("#/lesson/")).toEqual({ name: "not-found" });
    expect(parseRoute("#/lesson/a/b")).toEqual({ name: "not-found" });
  });
});
