# color-palette-generator — Defect 2: a palette size of 1 gives `#NaNNaNNaN`, wrong colours, or a crash

| Field | Value |
|---|---|
| Package | `@studiotoolkit/color-palette-generator` |
| Version | 1.1.1 + Issue #1 fix (develop @ 9428732) |
| Severity | Medium |
| Status | Fixed (pending commit) |
| Tests | `packages/color-palette-generator/test/palette-size-one.test.ts` (53 failed before the fix; all 83 pass after) |
| Related | Listed under "Known issues" in the 1.2.0 `CHANGELOG.md` |

## Summary

When `count` (the palette size) is `1`, four generators break:

- `generatePerceptualPalettes` **crashes** with `TypeError: Cannot read properties of undefined (reading 'r')`.
- `generateContrastPalettes`, `generateDataVisuals` and `generateAlgorithmic` return `#NaNNaNNaN` for their scale palettes.
- `generateContrastPalettes().apca` **silently returns black** (`#000000`) instead of its first colour.

Sizes 0 and 2 and above work. Users can reach this in the playground: the count input on the Build Palette Generator and Demo pages allows a minimum of 1.

## Steps to reproduce

```js
import {
  generatePerceptualPalettes,
  generateContrastPalettes,
  generateDataVisuals,
  generateAlgorithmic,
} from "@studiotoolkit/color-palette-generator";

const input = { base: ["#aabbcc"] };

generatePerceptualPalettes(input, 1);           // throws TypeError
generateContrastPalettes(input, 1).contrastScale; // ['#NaNNaNNaN']
generateContrastPalettes(input, 1).apca;          // ['#000000']
generateDataVisuals(input, 1).sequential;         // ['#NaNNaNNaN']
generateAlgorithmic(input, 1).temperature;        // ['#NaNNaNNaN']
```

## Actual vs expected

With `count = 1`, a scale palette should return its starting colour: the same as the first colour it returns for `count = 2`.

| Generator | Palettes | Actual (`count = 1`) | Expected |
|---|---|---|---|
| `generatePerceptualPalettes` | all 10 (`lab`, `lch`, `oklab`, `oklch`, `hct`, `cam16`, `hsl`, `hsv`, `jzazbz`, `ipt`) | throws `TypeError` | the input colour (`#aabbcc`) |
| `generateContrastPalettes` | `contrastScale` | `#NaNNaNNaN` | `#000000` |
| | `apca` | `#000000` (silently wrong) | `#bbc9d6` |
| `generateDataVisuals` | `sequential`, `diverging`, `spectral` | `#NaNNaNNaN` | `#75d2ff`, `#0a00ec`, `#0053e4` |
| `generateAlgorithmic` | `temperature`, `bezierInterpolation`, `easeInOut`, `blackbody`, `harmonicSeries`, `cubehelix` | `#NaNNaNNaN` | `#004c24`, `#0065ff`, `#001d6e`, `#ffcc95`, `#aad8ff`, `#000000` |

Expected values are for the input `#aabbcc`.

**Not affected:** `generateImagePalettes`, and every other palette of the four generators above, already return one valid colour at size 1. `generateHarmonyPalettes` ignores `count` for its fixed-size harmonies by design (a triad always has 3 colours).

## Root cause

**Scale palettes compute each colour's position as `t = i / (count - 1)`.** With `count = 1`, the only index is `i = 0`, so `t = 0 / 0 = NaN`. The code never handles the single-colour case. Every colour computed from `NaN` is `NaN`, and `rgbToHex` turns it into `#NaNNaNNaN`.

The same division appears in 11 places:

| File | Lines | Palettes |
|---|---|---|
| `src/generators/ContrastGenerator.ts` | 349, 414 | `contrastScale`, `apca` |
| `src/generators/PerceptualGenerator.ts` | 179 | all 10 techniques |
| `src/generators/DataVisualsGenerator.ts` | 154, 170, 263 | `sequential`, `diverging`, `spectral` |
| `src/generators/AlgorithmicGenerator.ts` | 371, 401, 417, 441, 528 | `temperature`, `bezierInterpolation`, `easeInOut`, `blackbody`, `cubehelix` |

Each palette fails differently:

- **Perceptual crashes** instead of returning `NaN`: `t` is used as an array index (`Math.floor(NaN)` → `rgbs[NaN]` → `undefined`), and `rgbToLab(undefined)` throws.
- **`apca` fails silently:** the `NaN` contrast target makes every comparison in its binary search false, so the search settles on black.
- **`harmonicSeries`** (`AlgorithmicGenerator.ts:478`) uses a different formula with the same flaw. It normalises with `(harmonic - 1/n) / (1 - 1/n)`, which is `0 / 0` when `n = 1`.

`HarmonyGenerator.ts:121` and `128` already guard against this with `(n - 1 || 1)`, which is why those palettes work. That guard was never applied to the other generators.

## Why it wasn't caught

No test used a palette size of 1. The Issue #1 sweep found it, and it was listed as a known issue in the 1.2.0 changelog.

## Suggested fix

1. Replace each `i / (n - 1)` with a shared helper that returns `0` when `n <= 1`, matching the guard `HarmonyGenerator` already uses.
2. In `harmonicSeries`, use `tH = 1` when `n = 1`.
3. Make `npx vitest run test/palette-size-one.test.ts` pass, and remove the "Known issues" entry from `CHANGELOG.md` once fixed.

## Resolution

- Added `scaleT(i, n)` in `src/utils/scale.ts`. It returns `0` when `n <= 1`, otherwise `i / (n - 1)`. All 11 scale divisions now call it.
- `harmonicSeries` uses `tH = 1` when `n = 1`.
- Output for sizes 2–20 was compared before and after the fix across 5 generators and 4 inputs, and is byte-for-byte identical.
- The "Known issues" entry in `CHANGELOG.md` is replaced by a "Fixed" entry under 1.2.0.
