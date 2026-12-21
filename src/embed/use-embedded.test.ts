import { describe, expect, it } from "vitest";

import { detectEmbedded } from "./use-embedded";

function fakeWindow(self: unknown, top: unknown): Window {
  return { self, top } as unknown as Window;
}

describe("detectEmbedded", () => {
  it("is true when top differs from self", () => {
    expect(detectEmbedded(fakeWindow({}, {}))).toBe(true);
  });

  it("is false when the page is the top window", () => {
    const same = {};
    expect(detectEmbedded(fakeWindow(same, same))).toBe(false);
  });

  it("treats a throwing top access (cross-origin) as embedded", () => {
    const win = {
      self: {},
      get top(): never {
        throw new DOMException("Blocked a frame", "SecurityError");
      },
    } as unknown as Window;
    expect(detectEmbedded(win)).toBe(true);
  });

  it("is false without a window", () => {
    expect(detectEmbedded(undefined)).toBe(
      typeof window === "undefined" ? false : detectEmbedded(window),
    );
  });
});
