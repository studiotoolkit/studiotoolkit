# RCA — Issue #1: short hex (`#fff`) and `#`-less hex produce `#NaNNaNNaN` palettes and NaN luminance

**Package:** `@studiotoolkit/color-palette-generator` v1.1.1
**Branch / commit:** develop @ 3947cba
**Date:** 2026-12-17
**Status:** Validated, reproducible
**Severity:** Medium-High

## 1. Validation

Reproduced against the local build (`packages/color-palette-generator/dist/`, Node 22). Output matches the report exactly.

| Call | Actual | Expected |
|---|---|---|
| `hexToRgb("#fff")` | `{r:255, g:15, b:NaN}` | `{r:255, g:255, b:255}` |
| `getLuminance("#fff")` | `NaN` | `1` |
| `getContrastRatio("#fff","#000")` | `NaN` (but `wcagContrast` gives `21`) | `21` |
| `getReadableTextColor("#fff")` | `#ffffff` (white text on white) | `#000000` |
| `generateHarmonyPalettes({base:["#abc"]}).complementary` | `['#NaNNaNNaN', '#NaNNaNNaN']` | `['#aabbcc', '#ccbbaa']` |
| `generateContrastPalettes({base:["#abc"]}, 5).wcag` | `['#000000','#000000','#ffffff','#ffffff','#000000']` | blue-grey scale, same as `#aabbcc` |
| `hexToRgb("ffffff")` | `{r:255, g:255, b:15}` | `{255,255,255}` or a `RangeError` |
| `getLuminance("ffffff")` | `0.928…` | `1` or a `RangeError` |

Control: `#aabbcc` gives the correct output (`['#aabbcc','#ccbbaa']`, and the WCAG scale `#263340, #131920, #bfccd9, …`).

## 2. Root cause

**Hex parsing is copied into each generator, and every copy except one assumes the input is exactly `#rrggbb`.**

Each generator file has its own private helper that reads the colour at fixed positions:

```ts
r: parseInt(hex.slice(1, 3), 16) / 255,
g: parseInt(hex.slice(3, 5), 16) / 255,
b: parseInt(hex.slice(5, 7), 16) / 255,
```

There are 8 copies:

- `src/generators/ContrastGenerator.ts:48`
- `src/generators/HarmonyGenerator.ts:20`
- `src/generators/PerceptualGenerator.ts:20`
- `src/generators/RadiumGenerator.ts:61` (`hexToRgb01`, used by the exported colour utilities)
- `src/generators/AlgorithmicGenerator.ts:121`
- `src/generators/DataVisualsGenerator.ts:115`
- `src/generators/ImageGenerator.ts:110`
- `src/generators/select60-30-10.ts:187` (safe, because its inputs are normalised first)

How this breaks:

- **`#fff`:** `slice(1,3)` = `"ff"`, `slice(3,5)` = `"f"` (read as 15), `slice(5,7)` = `""` (read as `NaN`). The `NaN` then flows through the RGB → HSL/Lab/LCH maths, and `rgbToHex` turns it into `#NaNNaNNaN`.
- **`ffffff` (no `#`):** every slice is off by one character, so the result is `{255, 255, 15}`. It's a valid-looking colour, just the wrong one. This is the worse case because nothing looks broken.

Only `select60-30-10.ts` gets this right. It runs every input through `_normaliseHex` (`select60-30-10.ts:168`) before parsing, which expands `#rgb`, makes the `#` optional, and throws `RangeError` on bad input. That helper is private to the file and the other generators never call it. That's why `wcagContrast`/`bestTextOn` work while `getContrastRatio`/`getReadableTextColor` (in `RadiumGenerator.ts:417-447`, built on the unsafe `hexToRgb01`) don't. The public API ends up with two contrast functions that disagree on the same input.

### Contributing factors

- There's no shared colour-parsing module, so the fix in `select60-30-10.ts` never reached the other generators.
- There's no input validation at the public API, so bad input produces `NaN` or wrong colours instead of an error.
- No test coverage: the only test file is `test/placeholder.test.ts`.

## 3. Impact

Each generator was checked with `#abc`, `aabbcc`, and `#aabbcc`:

| Generator / util | `#abc` | `aabbcc` |
|---|---|---|
| `generateHarmonyPalettes` | all `#NaNNaNNaN` | wrong hue (`#abbc0c…`) |
| `generatePerceptualPalettes` | all `#NaNNaNNaN` | wrong hue |
| `generateContrastPalettes` | `#NaNNaNNaN` in contrastScale, black/white elsewhere | wrong hue |
| `generateRadiumColors` | **falls back to `#ff0000` without warning** | same fallback |
| `hexToRgb` / `hexToRgba` / `getLuminance` / `getContrastRatio` / `getReadableTextColor` | NaN or wrong | wrong channels |
| `select60_30_10`, `wcagContrast`, `bestTextOn` | correct | correct |
| `generateAlgorithmic`, `generateDataVisuals`, `generateImagePalettes` | output doesn't depend on the input colour; not affected | not affected |

The original report misses two things:

- **Radium:** `extractColorFromArray` (`RadiumGenerator.ts:363-374`) only accepts `/^#[0-9a-fA-F]{6}$/`. Any `#rgb` or bare hex is skipped and the palette is built from red (`#ff0000`).
- **Why the contrast output looks plausible:** in `generateContrastPalettes`, `NaN` comparisons inside the contrast search evaluate to false, so it settles on black or white. That's why the reported `wcag` output looks "valid" when it's really garbage.

**Why Medium-High:** `#fff` and `#abc` are standard CSS shorthand, `getReadableTextColor("#fff")` returns white text on a white background (an accessibility failure), and the bare-hex case gives wrong colours with no error.

## 4. Recommended fix

1. Move `_normaliseHex` and `hexToRgb01` into one shared module (e.g. `src/utils/color.ts`) and delete the 8 copies.
2. Normalise every hex input once at each public entry point. Inputs then either become `#rrggbb` or throw `RangeError`, matching what `select60-30-10` already does.
3. In Radium, normalise each colour before checking it, so `#abc` is used instead of being skipped for `#ff0000`.
4. Point `getContrastRatio` and `getReadableTextColor` at the same code as `wcagContrast` and `bestTextOn` so the two pairs can't disagree.
5. Add regression tests for `#fff`, `#abc`, `aabbcc`, `ABC`, and invalid input like `#ggg` / `#ffff`, checking that the shorthand and full forms give identical output.

**Compatibility:** throwing on invalid input instead of returning `NaN` changes behaviour for callers, so it should go out as a minor version bump with a changelog note.

## 5. Repro script

```js
import {
  hexToRgb, getLuminance, getContrastRatio, wcagContrast,
  getReadableTextColor, bestTextOn,
  generateHarmonyPalettes, generateContrastPalettes,
} from "@studiotoolkit/color-palette-generator";

console.log(hexToRgb("#fff"));
console.log(getLuminance("#fff"));
console.log(getContrastRatio("#fff", "#000"), wcagContrast("#fff", "#000"));
console.log(getReadableTextColor("#fff"), bestTextOn("#fff"));
console.log(generateHarmonyPalettes({ base: ["#abc"] }).complementary);
console.log(generateContrastPalettes({ base: ["#abc"] }, 5).wcag);
console.log(hexToRgb("ffffff"));
console.log(getLuminance("ffffff"));
```
