import { describe, expect, test, vi } from "vitest";
import { createStepper } from "../src/engine/stepper.js";

describe("createStepper", () => {
  test("clamps at both ends", () => {
    const s = createStepper(3, vi.fn());
    s.prev();
    expect(s.index).toBe(0);
    s.goTo(9);
    expect(s.index).toBe(2);
    s.next();
    expect(s.index).toBe(2);
    s.goTo(-4);
    expect(s.index).toBe(0);
  });
  test("calls onChange only when the index changes", () => {
    const spy = vi.fn();
    const s = createStepper(3, spy);
    s.prev();
    expect(spy).not.toHaveBeenCalled();
    s.next();
    s.goTo(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(1);
    s.goTo(9);
    expect(spy).toHaveBeenLastCalledWith(2);
  });
});
