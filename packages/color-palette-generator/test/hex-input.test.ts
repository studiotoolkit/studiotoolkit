/**
 * Regression tests for Issue #1:
 *   short hex (#fff) and #-less hex produce #NaNNaNNaN palettes and NaN luminance.
 *
 * See documents/color-palette-issue1-rca.md for the root-cause analysis.
 *
 * Expected behaviour (per CSS Color 4, and matching _normaliseHex in
 * select60-30-10.ts):
 *   - "#rgb"   expands to "#rrggbb"
 *   - "#" is optional ("ffffff" == "#ffffff")
 *   - case-insensitive ("#ABC" == "#aabbcc")
 *   - anything else throws RangeError
 */
import { describe, it, expect } from "vitest";
import {
  hexToRgb,
  hexToRgba,
  getLuminance,
  getContrastRatio,
  getReadableTextColor,
  wcagContrast,
  bestTextOn,
  select60_30_10,
  generateHarmonyPalettes,
  generateContrastPalettes,
  generatePerceptualPalettes,
  generateRadiumColors,
} from "../src";

const HEX6 = /^#[0-9a-f]{6}$/;

const allColors = (out: Record<string, string[]>): string[] =>
  Object.values(out).flat();

// Equivalent spellings of the same colour.
const EQUIVALENTS: Array<[label: string, input: string]> = [
  ["#rgb shorthand", "#abc"],
  ["#-less rrggbb", "aabbcc"],
  ["#-less rgb", "abc"],
  ["uppercase #RGB", "#ABC"],
  ["uppercase #RRGGBB", "#AABBCC"],
];
const CANONICAL = "#aabbcc";

const INVALID = ["#ggg", "#ffff", "#fffffff", "", "#", "red", "#12345"];

// ─────────────────────────────────────────────────────────────
// Control: canonical #rrggbb input already works
// ─────────────────────────────────────────────────────────────

describe("control: canonical #rrggbb input", () => {
  it("hexToRgb('#ffffff')", () => {
    expect(hexToRgb("#ffffff")).toEqual({ r: 255, g: 255, b: 255 });
  });

  it("getLuminance('#ffffff') === 1", () => {
    expect(getLuminance("#ffffff")).toBeCloseTo(1, 6);
  });

  it("complementary of #aabbcc", () => {
    expect(
      generateHarmonyPalettes({ base: [CANONICAL] }).complementary,
    ).toEqual(["#aabbcc", "#ccbbaa"]);
  });

  it("wcagContrast / bestTextOn already accept #rgb", () => {
    expect(wcagContrast("#fff", "#000")).toBeCloseTo(21, 6);
    expect(bestTextOn("#fff")).toBe("#111111");
  });
});

// ─────────────────────────────────────────────────────────────
// Exact cases from the defect report
// ─────────────────────────────────────────────────────────────

describe("Issue #1 repro", () => {
  it("hexToRgb('#fff') -> {255,255,255}", () => {
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
  });

  it("getLuminance('#fff') -> 1", () => {
    expect(getLuminance("#fff")).toBeCloseTo(1, 6);
  });

  it("getContrastRatio('#fff','#000') -> 21", () => {
    expect(getContrastRatio("#fff", "#000")).toBeCloseTo(21, 6);
  });

  it("getContrastRatio agrees with wcagContrast for #fff/#000", () => {
    expect(getContrastRatio("#fff", "#000")).toBeCloseTo(
      wcagContrast("#fff", "#000"),
      6,
    );
  });

  it("getReadableTextColor('#fff') -> '#000000' (dark text on white)", () => {
    expect(getReadableTextColor("#fff")).toBe("#000000");
  });

  it("generateHarmonyPalettes(#abc).complementary === ['#aabbcc','#ccbbaa']", () => {
    expect(
      generateHarmonyPalettes({ base: ["#abc"] }).complementary,
    ).toEqual(["#aabbcc", "#ccbbaa"]);
  });

  it("generateContrastPalettes(#abc).wcag equals the #aabbcc scale", () => {
    expect(generateContrastPalettes({ base: ["#abc"] }, 5).wcag).toEqual(
      generateContrastPalettes({ base: [CANONICAL] }, 5).wcag,
    );
  });

  it("hexToRgb('ffffff') -> {255,255,255} (no channel shift)", () => {
    expect(hexToRgb("ffffff")).toEqual({ r: 255, g: 255, b: 255 });
  });

  it("getLuminance('ffffff') -> 1", () => {
    expect(getLuminance("ffffff")).toBeCloseTo(1, 6);
  });
});

// ─────────────────────────────────────────────────────────────
// Exported colour utilities: every spelling must match #aabbcc
// ─────────────────────────────────────────────────────────────

describe.each(EQUIVALENTS)("colour utilities with %s (%s)", (_label, input) => {
  it("hexToRgb matches canonical", () => {
    expect(hexToRgb(input)).toEqual(hexToRgb(CANONICAL));
  });

  it("hexToRgba matches canonical", () => {
    expect(hexToRgba(input, 0.5)).toBe(hexToRgba(CANONICAL, 0.5));
  });

  it("getLuminance matches canonical and is finite", () => {
    const l = getLuminance(input);
    expect(Number.isFinite(l)).toBe(true);
    expect(l).toBeCloseTo(getLuminance(CANONICAL), 10);
  });

  it("getContrastRatio matches canonical", () => {
    expect(getContrastRatio(input, "#000")).toBeCloseTo(
      getContrastRatio(CANONICAL, "#000000"),
      10,
    );
  });

  it("getReadableTextColor matches canonical", () => {
    expect(getReadableTextColor(input)).toBe(getReadableTextColor(CANONICAL));
  });

  it("wcagContrast matches canonical", () => {
    expect(wcagContrast(input, "#000")).toBeCloseTo(
      wcagContrast(CANONICAL, "#000000"),
      10,
    );
  });
});

// ─────────────────────────────────────────────────────────────
// Generators: every spelling must produce valid, identical palettes
// ─────────────────────────────────────────────────────────────

const GENERATORS: Array<
  [name: string, run: (hex: string) => Record<string, string[]>, ignoreKeys?: string[]]
> = [
  // harmonyPalette echoes the raw input, so it is compared separately.
  ["generateHarmonyPalettes", (h) => generateHarmonyPalettes({ base: [h] }, 5), ["harmonyPalette"]],
  ["generateContrastPalettes", (h) => generateContrastPalettes({ base: [h] }, 5)],
  ["generatePerceptualPalettes", (h) => generatePerceptualPalettes({ base: [h] }, 5)],
  ["generatePerceptualPalettes (2 colours)", (h) => generatePerceptualPalettes({ base: [h, "#123456"] }, 5)],
  ["generateRadiumColors", (h) => generateRadiumColors({ base: [h], accent: [h, h, h] })],
];

const without = (out: Record<string, string[]>, keys: string[] = []) =>
  Object.fromEntries(Object.entries(out).filter(([k]) => !keys.includes(k)));

describe.each(GENERATORS)("%s", (_name, run, ignoreKeys) => {
  it.each(EQUIVALENTS)("%s (%s): no NaN, all #rrggbb", (_l, input) => {
    const colors = allColors(without(run(input), ignoreKeys));
    expect(colors.length).toBeGreaterThan(0);
    for (const c of colors) expect(c).toMatch(HEX6);
  });

  it.each(EQUIVALENTS)("%s (%s): identical to #aabbcc output", (_l, input) => {
    expect(without(run(input), ignoreKeys)).toEqual(
      without(run(CANONICAL), ignoreKeys),
    );
  });
});

describe("generateRadiumColors: does not silently fall back to #ff0000", () => {
  it("#abc seed is used, not replaced by red", () => {
    expect(generateRadiumColors({ base: ["#abc"] })).toEqual(
      generateRadiumColors({ base: [CANONICAL] }),
    );
    expect(generateRadiumColors({ base: ["#abc"] })).not.toEqual(
      generateRadiumColors({ base: ["#ff0000"] }),
    );
  });
});

describe("select60_30_10: shorthand and canonical palettes agree", () => {
  it("#rgb palette == #rrggbb palette", () => {
    const short = select60_30_10(["#fff", "#abc", "#123", "#f80"]);
    const full = select60_30_10(["#ffffff", "#aabbcc", "#112233", "#ff8800"]);
    expect(short).toEqual(full);
  });
});

// ─────────────────────────────────────────────────────────────
// Invalid input must throw RangeError, not return NaN / wrong colours
// ─────────────────────────────────────────────────────────────

describe.each(INVALID)("invalid input %j", (bad) => {
  it("hexToRgb throws RangeError", () => {
    expect(() => hexToRgb(bad)).toThrow(RangeError);
  });

  it("getLuminance throws RangeError", () => {
    expect(() => getLuminance(bad)).toThrow(RangeError);
  });

  it("getContrastRatio throws RangeError", () => {
    expect(() => getContrastRatio(bad, "#000000")).toThrow(RangeError);
  });

  it("getReadableTextColor throws RangeError", () => {
    expect(() => getReadableTextColor(bad)).toThrow(RangeError);
  });

  it("wcagContrast throws RangeError (already does)", () => {
    expect(() => wcagContrast(bad, "#000000")).toThrow(RangeError);
  });

  it("generateHarmonyPalettes throws RangeError", () => {
    expect(() => generateHarmonyPalettes({ base: [bad] })).toThrow(RangeError);
  });

  it("generateContrastPalettes throws RangeError", () => {
    expect(() => generateContrastPalettes({ base: [bad] })).toThrow(RangeError);
  });

  it("generatePerceptualPalettes throws RangeError", () => {
    expect(() => generatePerceptualPalettes({ base: [bad] })).toThrow(RangeError);
  });
});
