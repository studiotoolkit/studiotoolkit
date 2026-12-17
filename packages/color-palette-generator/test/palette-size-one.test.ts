/**
 * Regression tests for color-palette-generator Defect 2:
 *   a palette size (count) of 1 gives #NaNNaNNaN, wrong colours, or a crash.
 *
 * See documents/color-palette-generator-defect-2.md.
 *
 * Expected: with count = 1, every generator returns one valid "#rrggbb"
 * colour per palette, and a scale palette returns its starting colour
 * (the same as the first colour it returns for count = 2).
 */
import { describe, it, expect } from "vitest";
import {
  generateAlgorithmic,
  generateContrastPalettes,
  generateDataVisuals,
  generateImagePalettes,
  generatePerceptualPalettes,
} from "../src";

type Palettes = Record<string, string[]>;
type Generator = (input: Palettes, count: number) => Palettes;

const HEX6 = /^#[0-9a-f]{6}$/;

const INPUTS: Array<[label: string, input: Palettes]> = [
  ["one colour", { base: ["#aabbcc"] }],
  ["three colours", { base: ["#aabbcc", "#123456", "#ff8800"] }],
];

// Generators whose output size follows `count`. Harmony is left out: its
// palettes have fixed sizes by design (a triad always has 3 colours).
const GENERATORS: Array<[name: string, run: Generator]> = [
  ["generateContrastPalettes", generateContrastPalettes as Generator],
  ["generatePerceptualPalettes", generatePerceptualPalettes as Generator],
  ["generateDataVisuals", generateDataVisuals as unknown as Generator],
  ["generateAlgorithmic", generateAlgorithmic as unknown as Generator],
  ["generateImagePalettes", generateImagePalettes as unknown as Generator],
];

// Scale palettes that spread colours from t = 0 to t = 1. With count = 1
// they must return their starting colour (t = 0).
const SCALES: Array<[name: string, run: Generator, keys: string[]]> = [
  ["generateContrastPalettes", generateContrastPalettes as Generator, ["contrastScale", "apca"]],
  [
    "generatePerceptualPalettes",
    generatePerceptualPalettes as Generator,
    ["lab", "lch", "oklab", "oklch", "hct", "cam16", "hsl", "hsv", "jzazbz", "ipt"],
  ],
  ["generateDataVisuals", generateDataVisuals as unknown as Generator, ["sequential", "diverging", "spectral"]],
  [
    "generateAlgorithmic",
    generateAlgorithmic as unknown as Generator,
    ["temperature", "bezierInterpolation", "easeInOut", "blackbody", "harmonicSeries", "cubehelix"],
  ],
];

// ─────────────────────────────────────────────────────────────
// Control: sizes 0 and 2 already work
// ─────────────────────────────────────────────────────────────

describe.each(GENERATORS)("control: %s", (_name, run) => {
  it.each(INPUTS)("count = 2 with %s gives valid #rrggbb", (_l, input) => {
    for (const colors of Object.values(run(input, 2))) {
      expect(colors).toHaveLength(2);
      for (const c of colors) expect(c).toMatch(HEX6);
    }
  });

  it.each(INPUTS)("count = 0 with %s gives empty palettes", (_l, input) => {
    for (const colors of Object.values(run(input, 0))) expect(colors).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────
// count = 1: no crash, one valid colour per palette
// ─────────────────────────────────────────────────────────────

describe.each(GENERATORS)("%s with count = 1", (_name, run) => {
  it.each(INPUTS)("%s: does not throw", (_l, input) => {
    expect(() => run(input, 1)).not.toThrow();
  });

  it.each(INPUTS)("%s: every palette is one valid #rrggbb colour", (_l, input) => {
    const out = run(input, 1);
    expect(Object.keys(out).length).toBeGreaterThan(0);
    for (const [key, colors] of Object.entries(out)) {
      expect(colors, key).toHaveLength(1);
      expect(colors[0], key).toMatch(HEX6);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// count = 1: scale palettes return their starting colour
// ─────────────────────────────────────────────────────────────

describe.each(SCALES)("%s scale palettes with count = 1", (_name, run, keys) => {
  describe.each(INPUTS)("%s", (_l, input) => {
    it.each(keys)("%s equals the first colour at count = 2", (key) => {
      let one: Palettes | undefined;
      try {
        one = run(input, 1);
      } catch {
        one = undefined;
      }
      expect(one?.[key]).toEqual([run(input, 2)[key][0]]);
    });
  });
});

describe("generatePerceptualPalettes with count = 1", () => {
  it("returns the input colour itself (start of the gradient)", () => {
    const out = generatePerceptualPalettes({ base: ["#aabbcc"] }, 1);
    expect(out.oklab).toEqual(["#aabbcc"]);
  });
});
