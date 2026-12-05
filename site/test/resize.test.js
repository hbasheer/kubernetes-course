import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_WIDTH, MAX_WIDTH, MIN_WIDTH, clampWidth, mountResize, widthFromPointer } from "../src/resize.js";

const memoryStorage = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};

describe("sidebar resize", () => {
  let shell;
  let storage;
  beforeEach(() => {
    document.documentElement.dir = "ltr";
    document.body.innerHTML = '<div class="shell"><nav class="sidebar"></nav><main></main></div>';
    shell = document.querySelector(".shell");
    storage = memoryStorage();
  });

  it("clamps widths to the allowed range", () => {
    expect(clampWidth(50)).toBe(MIN_WIDTH);
    expect(clampWidth(9999)).toBe(MAX_WIDTH);
    expect(clampWidth(333.6)).toBe(334);
    expect(clampWidth(NaN)).toBe(DEFAULT_WIDTH);
  });

  it("measures from the left edge in English and from the right edge in Arabic", () => {
    expect(widthFromPointer({ clientX: 300, left: 0, right: 1200, rtl: false })).toBe(300);
    expect(widthFromPointer({ clientX: 900, left: 0, right: 1200, rtl: true })).toBe(300);
  });

  it("adds a separator that the arrow keys resize, remembers the width and resets on double-click", () => {
    const handle = mountResize(shell, { storage });
    expect(handle.getAttribute("role")).toBe("separator");
    expect(shell.style.getPropertyValue("--side-w")).toBe(`${DEFAULT_WIDTH}px`);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    expect(shell.style.getPropertyValue("--side-w")).toBe(`${DEFAULT_WIDTH + 20}px`);
    expect(storage.getItem("sidebar-width")).toBe(String(DEFAULT_WIDTH + 20));
    handle.dispatchEvent(new MouseEvent("dblclick"));
    expect(shell.style.getPropertyValue("--side-w")).toBe(`${DEFAULT_WIDTH}px`);
  });

  it("widens with the left arrow when the page is right to left", () => {
    document.documentElement.dir = "rtl";
    shell.style.direction = "rtl";
    const handle = mountResize(shell, { storage });
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    expect(shell.style.getPropertyValue("--side-w")).toBe(`${DEFAULT_WIDTH + 20}px`);
  });

  it("starts from the saved width and ignores storage that throws", () => {
    storage.setItem("sidebar-width", "360");
    mountResize(shell, { storage });
    expect(shell.style.getPropertyValue("--side-w")).toBe("360px");
    const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    document.body.innerHTML = '<div class="shell"></div>';
    const other = document.querySelector(".shell");
    const handle = mountResize(other, { storage: broken });
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    expect(other.style.getPropertyValue("--side-w")).toBe(`${DEFAULT_WIDTH + 20}px`);
  });
});
