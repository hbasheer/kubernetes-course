import { describe, expect, test } from "vitest";
import { computeFrame } from "../src/engine/frame.js";

const d = {
  nodes: [
    { id: "a", label: "A", kind: "browser", x: 1, y: 2 },
    { id: "b", label: "B", kind: "server", x: 3, y: 4 },
  ],
};

describe("computeFrame", () => {
  test("show limits visibility", () => {
    const f = computeFrame(d, { caption: "", show: ["a"] });
    expect(f.nodes.find((n) => n.id === "a").visible).toBe(true);
    expect(f.nodes.find((n) => n.id === "b").visible).toBe(false);
  });
  test("absent show makes all nodes visible", () => {
    expect(computeFrame(d, { caption: "" }).nodes.every((n) => n.visible)).toBe(true);
  });
  test("highlight marks nodes", () => {
    const f = computeFrame(d, { caption: "", highlight: ["b"] });
    expect(f.nodes.map((n) => n.highlighted)).toEqual([false, true]);
  });
  test("flow is null when absent and passed through when present", () => {
    expect(computeFrame(d, { caption: "" }).flow).toBeNull();
    const flow = { from: "a", to: "b", label: "x", tone: "request" };
    expect(computeFrame(d, { caption: "", flow }).flow).toEqual(flow);
  });
  test("keeps node geometry", () => {
    expect(computeFrame(d, { caption: "" }).nodes[1]).toEqual({
      id: "b", label: "B", kind: "server", x: 3, y: 4, visible: true, highlighted: false,
    });
  });
});
