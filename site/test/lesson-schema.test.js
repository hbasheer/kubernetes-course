import { describe, expect, test } from "vitest";
import { validateLesson } from "../src/lesson-schema.js";

const HASH = "a".repeat(64);

const base = () => ({
  id: "02-sqli",
  number: 2,
  title: "SQL injection",
  track: "Injection",
  summary: "Break a query.",
  kind: "lab",
  diagram: {
    nodes: [
      { id: "browser", label: "Browser", kind: "browser", x: 10, y: 10 },
      { id: "db", label: "DB", kind: "db", x: 200, y: 10 },
    ],
  },
  steps: [
    { caption: "one", show: ["browser"] },
    { caption: "two", highlight: ["db"], flow: { from: "browser", to: "db", label: "q", tone: "attack" } },
  ],
  code: {
    vulnerable: { lang: "js", source: "a" },
    fixed: { lang: "js", source: "b" },
    explanation: "why",
  },
  lab: {
    flags: [{ id: "union", objective: "get it", hints: ["h"], hash: HASH }],
  },
  checklist: [{ id: "c1", text: "t" }],
});

describe("validateLesson", () => {
  test("accepts a valid lesson", () => {
    expect(validateLesson(base())).toEqual([]);
  });
  test("exercise lessons may omit code", () => {
    const l = base();
    l.kind = "exercise";
    delete l.code;
    expect(validateLesson(l)).toEqual([]);
  });
  test("rejects empty steps", () => {
    expect(validateLesson({ ...base(), steps: [] })).toContain("02-sqli: steps must not be empty");
  });
  test("rejects flow to unknown node", () => {
    const l = base();
    l.steps.push({ caption: "x" }, { caption: "y", flow: { from: "browser", to: "dbx", label: "q", tone: "attack" } });
    expect(validateLesson(l)).toContain("02-sqli: step 3 flow.to 'dbx' is not a node");
  });
  test("rejects unknown flow.from, show and highlight ids", () => {
    const l = base();
    l.steps[0] = { caption: "x", show: ["nope"], highlight: ["nah"], flow: { from: "zz", to: "db", label: "q", tone: "attack" } };
    const errors = validateLesson(l);
    expect(errors).toContain("02-sqli: step 0 show 'nope' is not a node");
    expect(errors).toContain("02-sqli: step 0 highlight 'nah' is not a node");
    expect(errors).toContain("02-sqli: step 0 flow.from 'zz' is not a node");
  });
  test("lab requires code", () => {
    const l = base();
    delete l.code;
    expect(validateLesson(l)).toContain("02-sqli: kind 'lab' requires code");
  });
  test("rejects unknown kind", () => {
    expect(validateLesson({ ...base(), kind: "quiz" })).toContain("02-sqli: kind must be 'lab', 'exercise' or 'walkthrough'");
  });
  test("rejects bad flag hash", () => {
    const l = base();
    l.lab.flags[0].hash = "ABC";
    expect(validateLesson(l)).toContain("02-sqli: flag 'union' hash must be 64 hex chars");
  });
  test("rejects uppercase hex hash", () => {
    const l = base();
    l.lab.flags[0].hash = "A".repeat(64);
    expect(validateLesson(l)).toContain("02-sqli: flag 'union' hash must be 64 hex chars");
  });
  test("rejects empty flags", () => {
    const l = base();
    l.lab.flags = [];
    expect(validateLesson(l)).toContain("02-sqli: lab.flags must not be empty");
  });
  test("rejects duplicate flag ids", () => {
    const l = base();
    l.lab.flags.push({ ...l.lab.flags[0] });
    expect(validateLesson(l)).toContain("02-sqli: duplicate flag id 'union'");
  });
  test("rejects duplicate checklist ids", () => {
    const l = base();
    l.checklist.push({ id: "c1", text: "again" });
    expect(validateLesson(l)).toContain("02-sqli: duplicate checklist id 'c1'");
  });
  test("reports missing required fields", () => {
    const errors = validateLesson({ id: "x" });
    expect(errors).toContain("x: title is required");
    expect(errors).toContain("x: diagram.nodes is required");
    expect(errors).toContain("x: steps must not be empty");
    expect(errors).toContain("x: lab.flags must not be empty");
  });
  test("flag missing fields are reported", () => {
    const l = base();
    l.lab.flags = [{ id: "f" }];
    const errors = validateLesson(l);
    expect(errors).toContain("02-sqli: flag 'f' objective is required");
    expect(errors).toContain("02-sqli: flag 'f' hints is required");
    expect(errors).toContain("02-sqli: flag 'f' hash must be 64 hex chars");
  });
});
