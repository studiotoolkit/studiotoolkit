# color-palette — Defect 1: short hex (`#abc`) and `#`-less hex render wrong swatch colours

| Field | Value |
|---|---|
| Package | `@studiotoolkit/color-palette` |
| Version | 1.1.1 (develop @ 3947cba) |
| Component | `ColorPalette` |
| Severity | Medium-High |
| Status | Open |
| Related | `@studiotoolkit/color-palette-generator` Issue #1 (same root cause) |

## Summary

`ColorPalette` assumes every colour in `paletteData` is a 7-character `#rrggbb` string. With CSS shorthand (`#abc`) or hex without the `#` (`aabbcc`), the swatch colours come out wrong, and nothing reports an error. The hex labels still show the original value, so each label no longer matches its swatch:

- Shorthand hex renders as flat grey or black.
- `#`-less hex renders as a different hue.

## Steps to reproduce

```tsx
import { ColorPalette } from "@studiotoolkit/color-palette";

<ColorPalette
  paletteData={{ test: ["#aabbcc", "#abc", "aabbcc", "#36c", "3366cc"] }}
  displayType="table"
  parts={1}
  saturation1={50}
  brightness1={50}
/>
```

## Actual result

| Input | Rendered swatch colour |
|---|---|
| `#aabbcc` | `#407fbf` |
| `#abc` | `#404040` (grey) |
| `aabbcc` | `#b3bf40` (yellow-green) |
| `#36c` | `#404040` (grey) |
| `3366cc` | `#78bf40` (green) |

With saturation 100 and brightness 50, `#abc` and `#36c` render as `#000000`.

With `parts={3}`, the third band shows the original colour correctly, because the browser reads `#abc` itself. That band then contradicts the two adjusted bands above it.

## Expected result

`#abc`, `#aabbcc`, `aabbcc` and `#ABC` render identically, following the CSS Color 4 shorthand rules:

| Input | Expected |
|---|---|
| `#abc`, `aabbcc` | `#407fbf` |
| `#36c`, `3366cc` | `#406abf` |

Invalid colours (such as `red` or `#ggg`) should not quietly turn grey. Either show the original value unchanged with a console warning, or show a clearly invalid state.

## Root cause

The colour parser in `src/ColorPalette.tsx:32` reads each channel from a fixed position:

```ts
const hexToRgb = (hex: string) => ({
  r: parseInt(hex.slice(1, 3), 16) / 255,
  g: parseInt(hex.slice(3, 5), 16) / 255,
  b: parseInt(hex.slice(5, 7), 16) / 255,
});
```

- **`#abc`:** the green and blue channels come out as `15` and `NaN`. In `rgbToHsl`, the `NaN` turns the hue into `NaN`. `hslToRgb`'s `hue2rgb` then falls through every comparison and returns the same value for all three channels. The result is a grey at the chosen brightness, not `#NaNNaNNaN`, which is why nothing looks obviously broken.
- **`aabbcc`:** every channel is read one character off (`"ab"`, `"bc"`, `"c"`), so the result is a valid-looking but different colour.

`applySB` (`src/ColorPalette.tsx:102`) uses this parser for every adjusted band: in the swatch layout (`src/ColorPalette.tsx:153-161`, `191`) and in table cells (`src/ColorPalette.tsx:297-308`). Hex labels print the original string, so they aren't affected.

## Why it wasn't caught

`test/ColorPalette.test.tsx` covers layout, rendering and props. No test checks a rendered colour value or uses shorthand or `#`-less input.

## Suggested fix

1. Normalise every colour before parsing (accept `#rgb` and `#rrggbb`, `#` optional, any case), using the same normaliser as the `color-palette-generator` fix.
2. For invalid input, render the original value unchanged and log a warning, rather than throwing during render.
3. Add tests that check the rendered colour for `#abc`, `aabbcc`, `#ABC` and invalid input against the `#aabbcc` result.
