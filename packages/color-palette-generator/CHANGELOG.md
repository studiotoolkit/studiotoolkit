# Changelog

All notable changes to `@studiotoolkit/color-palette-generator` are documented here.

## [1.2.0] — 2026-12-17

### Fixed

- **Short hex and hex without `#` produced broken colours (Issue #1).**
  Several generators and colour utilities only understood the full `#rrggbb` form. Shorthand such as `#fff`, or hex without the `#` such as `ffffff`, gave `NaN` values, `#NaNNaNNaN` palettes, or silently wrong colours. For example, `getReadableTextColor("#fff")` picked white text for a white background.
  All colour inputs now go through one shared parser. `#rgb`, `#rrggbb`, `rgb` and `rrggbb`, in any letter case, now give identical results everywhere.
  Affected: `generateHarmonyPalettes`, `generateContrastPalettes`, `generatePerceptualPalettes`, `generateRadiumColors`, `hexToRgb`, `hexToRgba`, `getLuminance`, `getContrastRatio` and `getReadableTextColor`.
- **`generateRadiumColors` ignored shorthand base colours.** A base colour like `#abc` was skipped and the palette was built from red (`#ff0000`). It is now used as given.
- **`getContrastRatio` / `wcagContrast` and `getReadableTextColor` / `bestTextOn` no longer disagree** on the same input. Each pair now reads colours the same way.
- **A palette size of 1 gave `#NaNNaNNaN`, wrong colours, or a crash (Defect 2).**
  With `count = 1`, `generatePerceptualPalettes` threw a `TypeError`. `generateContrastPalettes`, `generateDataVisuals` and `generateAlgorithmic` returned `#NaNNaNNaN` for their scale palettes, and `apca` silently returned black.
  A one-colour scale now returns its starting colour, the same as the first colour for `count = 2`. Output for sizes 2 and above is unchanged.

### Changed

- **Invalid colour input now throws an error.** Values that aren't valid hex colours, such as `#ggg`, `#12345`, `red` or `""`, now throw a `RangeError` instead of returning `NaN` or a wrong colour. A value that isn't a string throws a `TypeError`. This matches what `select60_30_10` already did. If you pass colours from user input, validate them or catch the error.

### Added

- Regression tests covering shorthand, `#`-less, uppercase and invalid hex input across all colour utilities and generators.
- Regression tests for a palette size of 1 across every generator whose output size follows `count`.

### Dependencies

- `typescript` 6.0.3 → **7.0.2** (the build compiler)
- `vite` 8.3.6 → **8.4.4**. This fixes a critical Vite advisory ([GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)) where a dev server exposed to the network allowed remote code execution

No change for users: these are development dependencies only. The published JavaScript API is unchanged, and the generated type definitions (`.d.ts`) were compared with TypeScript 6 output and are identical.

### Development

- `npm run lint` works again. The script used the removed `--ext` flag and the package had no ESLint config; it now runs `eslint src` with the shared workspace config (`eslint.config.mjs`).
- `vite.config.ts` is now `vite.config.mts` and uses `import.meta.dirname`, which removes Vite's config-loader warning. The package keeps shipping CommonJS (`dist/index.js`) and ESM (`dist/index.mjs`).
- Removed unused initial values that the linter flagged (no behaviour change).
