import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { parseHex } from "./contrast";
import { hexToOklch, oklchToHex } from "./oklch";

describe("oklch", () => {
  it("matches reference values", () => {
    const white = hexToOklch("#ffffff");
    expect(white.l).toBeCloseTo(1, 3);
    expect(white.c).toBeCloseTo(0, 3);
    expect(hexToOklch("#000000").l).toBeCloseTo(0, 3);
    // CSS Color 4 reference: #ff0000 is oklch(0.628 0.2577 29.23)
    const red = hexToOklch("#ff0000");
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
  });

  it("round-trips every sRGB color within one step per channel", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffff }), (value) => {
        const hex = `#${value.toString(16).padStart(6, "0")}`;
        const back = parseHex(oklchToHex(hexToOklch(hex)))!;
        const original = parseHex(hex)!;
        expect(Math.abs(back.r - original.r)).toBeLessThanOrEqual(1);
        expect(Math.abs(back.g - original.g)).toBeLessThanOrEqual(1);
        expect(Math.abs(back.b - original.b)).toBeLessThanOrEqual(1);
      }),
    );
  });

  it("maps out-of-gamut colors by reducing chroma only", () => {
    const hex = oklchToHex({ l: 0.8, c: 0.4, h: 140 });
    const mapped = hexToOklch(hex);
    expect(mapped.l).toBeCloseTo(0.8, 2);
    expect(mapped.c).toBeLessThan(0.4);
    expect(Math.abs(mapped.h - 140)).toBeLessThan(2);
  });
});
