# Changelog

All notable changes to the StudioToolkit playground are documented here.

## [Unreleased]

### Added

- **The header shows the Studio Toolkit name** in the logo's colors, followed by the version.
- **Package cards on the landing page**, one per npm package, with a preview image, version, number of tests passed, total npm downloads, and links to the demo, npm and source. The content comes from `src/data/packages.json`; versions and test counts come from `src/data/package-stats.json`, which `pnpm --filter colors update-stats` regenerates by running every test suite.
- **Issue counts on the landing page**: total issues, open defects and closed defects, fetched from GitHub in the browser.
- **Commits per month on the landing page** for the last 12 months, across the public repositories. Each month links to its activity on GitHub.

### Changed

- The menu items are colored to match the logo, and the current page is filled with its color.
- The large logo and tagline are removed from the landing page, as the header now shows the name.
- The page title is now "Studio Toolkit" instead of "Colors".

## [1.0.4] — 2026-12-17

### Fixed

- **The header now shows the real playground version** (`v1.0.4`) instead of a hardcoded `v1.0`. The version is read from `package.json` at build time, so it updates automatically with each release.
- **Build Color Wheel: saturation and brightness now match the wheel.** The inputs, and values typed into the code box, are clamped to 0–100, so a value like `150` no longer leaves the input and generated code showing `saturation={150}` while the wheel uses 100. A value that isn't a number (e.g. `saturation={abc}`) keeps the current setting.

### Added

- **Accepted colour formats are shown under the input palette** on the Build Color Palette and Build Palette Generator pages: `#rgb` or `#rrggbb`, `#` optional, any case.

### Changed — from package fixes

The playground uses the packages from this repository, so it picks up these fixes:

- **Short hex works everywhere** (`color-palette-generator` Issue #1, `color-palette` Defect 1). Colours like `#abc` or `aabbcc` in the input JSON now give the right palettes and swatches, instead of `#NaNNaNNaN`, grey or a shifted hue.
- **Invalid colours give a clear message.** On Build Palette Generator, a value like `#ggg` now shows an "Invalid hex color" error instead of a broken palette. The Radium button is the exception: it falls back to red when no valid colour is given, as before. On Build Color Palette, non-hex values such as `red` are shown unchanged instead of grey.
- **A palette size of 1 works** (`color-palette-generator` Defect 2). Setting the count to 1 on Build Palette Generator or the Demo page no longer crashes the Perceptual generator or returns `#NaNNaNNaN`.
- **Color wheel output is always valid hex** (`color-wheel` Defect 1), even for out-of-range saturation or brightness.

### Dependencies

- `react-router-dom` 7.18.5 → 7.18.7 (runtime)
- TypeScript 6.0 → **7.0.2** for type-checking (`tsc -b` in `build:check`)
- `vite` 8.3.6 → **8.4.4**, fixing the critical dev-server advisory [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7). This matters when running `vite --host`
- `eslint` 10.14.0 → 10.17.0, `typescript-eslint` 8.72.1 → 8.76.0, `globals` 17.14.0 → 17.15.0, `eslint-plugin-react-refresh` 0.5.7 → 0.5.8
- `@vitejs/plugin-react` 6.2.1 → 6.3.1, `@types/react` 19.3.0 → 19.3.4, `@types/node` 26.6.6 → 26.6.12

typescript-eslint does not support TypeScript 7 yet (support is expected with TypeScript 7.1). Following the TypeScript team's guidance, `typescript` is aliased to `@typescript/typescript6` (the TypeScript 6 API, used by ESLint), and TypeScript 7 is installed as `typescript7`, which provides `tsc`. When typescript-eslint supports TypeScript 7, replace both aliases with a plain `"typescript": "^7.x"`.
