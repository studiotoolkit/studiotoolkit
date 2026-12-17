# color-wheel — Defect 1: out-of-range `saturation` / `brightness` produce invalid hex in the palette output

| Field | Value |
|---|---|
| Package | `@studiotoolkit/color-wheel` |
| Version | 1.1.1 (develop @ 3947cba) |
| Component | `ColorWheel` |
| Severity | Medium |
| Status | Open |

## Summary

`ColorWheel` builds its harmony palette from hue, saturation and lightness, but never clamps the `saturation` and `brightness` props (stored internally as `lightness`). A value outside 0–100, even slightly (`100.4`), or `NaN`, produces strings that aren't valid hex colours, such as `#13f-40-40` or `#NaNNaNNaN`. These strings are returned in the palette output that consumers pass on to other packages. Negative saturation produces valid hex but the wrong colour.

## Steps to reproduce

```tsx
import { ColorWheel } from "@studiotoolkit/color-wheel";

// Any of these values for saturation / brightness:
<ColorWheel saturation={150} />
<ColorWheel saturation={100.4} />
<ColorWheel brightness={120} />
<ColorWheel brightness={-10} />
<ColorWheel saturation={NaN} />
```

Read the palette passed to `onColorsChange` at base hue 0.

## Actual result

| Props (hue 0, s = saturation, l = brightness) | Palette colour |
|---|---|
| s=100, l=50 | `#ff0000` ✓ |
| s=150, l=50 | `#13f-40-40` |
| s=100.4, l=50 | `#100-1-1` |
| s=100, l=120 | `#ff165165` |
| s=100, l=-10 | `#-330000` |
| s=-20, l=50 | `#669999` (valid hex, but cyan instead of red) |
| s=NaN, l=50 | `#NaNNaNNaN` |

## Expected result

Every palette colour is a valid `#rrggbb` string. Out-of-range values are clamped to 0–100 (s=150 → `#ff0000`, l=120 → `#ffffff`, l=-10 → `#000000`). `NaN` falls back to the default value (saturation 100, brightness 50).

## Root cause

`src/ColorWheel.tsx:380-412`:

- **`hslToRgb`** divides `s` and `l` by 100 without clamping. With `s > 1`, the chroma `c` exceeds 1 and `m = l - c/2` goes negative, so channels fall outside 0–255 (for example `319` or `-64`).
- **`rgbToHex`** does `x.toString(16).padStart(2, "0")` with no clamping. A value over 255 gives 3 hex digits (`319` → `"13f"`), and a negative value keeps its minus sign (`-64` → `"-40"`). `NaN` gives `"NaN"`.
- **The props** `saturation` and `brightness` go straight into state (`src/ColorWheel.tsx:206-209`, `283`) and into `generatePalette` (`src/ColorWheel.tsx:457`) without any range check.

Hue isn't affected, because it's always wrapped into 0–360 by `wrapHue`.

## Suggested fix

1. Clamp `saturation` and `brightness` to 0–100 when reading props, falling back to the default for `NaN` or values that aren't numbers.
2. In `rgbToHex`, round each channel and clamp it to 0–255.
3. Add tests for saturation/brightness values of 0, 100, 100.4, 150, -20, 120, -10 and `NaN`, checking that every palette colour matches `/^#[0-9a-f]{6}$/`.
