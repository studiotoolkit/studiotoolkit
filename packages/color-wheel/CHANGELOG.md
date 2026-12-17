# Changelog

All notable changes to `@studiotoolkit/color-wheel` are documented here.

## [1.1.2] — 2026-12-17

### Fixed

- **Out-of-range `saturation` or `brightness` produced invalid colours (Defect 1).**
  Values outside 0–100, even slightly (`100.4`), or `NaN`, produced strings that aren't valid hex colours, such as `#13f-40-40` or `#NaNNaNNaN`, in the palette passed to `onColorsChange`. Negative saturation produced a valid but wrong colour.
  `saturation` and `brightness` are now clamped to 0–100, both on first render and when the props change. `NaN` falls back to the defaults (saturation 100, brightness 50). Every palette colour is now a valid `#rrggbb` string, and the wheel drawing uses the same clamped values.

### Added

- Regression tests for out-of-range, fractional, infinite and `NaN` values of `saturation` and `brightness` across every harmony mode.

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
- The linter reports 16 `react-hooks/set-state-in-effect` warnings (state set inside `useEffect`). These are tracked as follow-up work.
