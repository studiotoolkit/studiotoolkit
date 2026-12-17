# Changelog

All notable changes to `@studiotoolkit/color-palette` are documented here.

## [1.1.2] — 2026-12-17

### Fixed

- **Short hex and hex without `#` rendered the wrong swatch colours (Defect 1).**
  Shorthand such as `#abc` was drawn as flat grey or black, and hex without the `#` such as `aabbcc` was drawn as a different hue. No error was shown, and the hex label still printed the original value, so labels didn't match their swatches.
  Colours are now normalised before saturation and brightness are applied. `#rgb`, `#rrggbb`, `rgb` and `rrggbb`, in any letter case, now render identically in every layout (`table`, `square`, `circle`, `triangle`, `block`) and every band (`parts` 1–3).

### Changed

- **Colours that aren't hex are now drawn as given instead of turning grey.** Values such as `red` or `rgb(10, 20, 30)` are shown unchanged, without the saturation/brightness adjustment. A `console.warn` is logged once per value so you can spot them.

### Added

- Regression tests for shorthand, `#`-less, uppercase and non-hex colour input across all layouts and `parts` settings.

### Dependencies

- `typescript` 6.0.3 → **7.0.2** (the build compiler)
- `vite` 8.3.6 → **8.4.4**. This fixes a critical Vite advisory ([GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)) where a dev server exposed to the network allowed remote code execution
- `@vitejs/plugin-react` 6.2.1 → 6.3.1
- `@types/react` 19.3.0 → 19.3.4

No change for users: these are development dependencies only. The published JavaScript API is unchanged, and the generated type definitions (`.d.ts`) were compared with TypeScript 6 output and are identical.

### Development

- `npm run lint` works again. The script used the removed `--ext` flag and the package had no ESLint config; it now runs `eslint src` with the shared workspace config (`eslint.config.mjs`).
- `vite.config.ts` and `vitest.config.ts` are now `.mts` files and use `import.meta.dirname`, which removes Vite's config-loader warning. The package keeps shipping CommonJS (`dist/index.js`) and ESM (`dist/index.mjs`).
- Removed unused initial values that the linter flagged (no behaviour change).
