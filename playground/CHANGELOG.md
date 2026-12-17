# Changelog

All notable changes to the StudioToolkit playground are documented here.

## [1.0.4] — Unreleased

### Fixed

- **Build Color Wheel: saturation and brightness now match the wheel.** The inputs, and values typed into the code box, are clamped to 0–100, so a value like `150` no longer leaves the input and generated code showing `saturation={150}` while the wheel uses 100. A value that isn't a number (e.g. `saturation={abc}`) keeps the current setting.

### Added

- **Accepted colour formats are shown under the input palette** on the Build Color Palette and Build Palette Generator pages: `#rgb` or `#rrggbb`, `#` optional, any case.

### Changed — from package fixes

The playground uses the packages from this repository, so it picks up these fixes:

- **Short hex works everywhere** (`color-palette-generator` Issue #1, `color-palette` Defect 1). Colours like `#abc` or `aabbcc` in the input JSON now give the right palettes and swatches, instead of `#NaNNaNNaN`, grey or a shifted hue.
- **Invalid colours give a clear message.** On Build Palette Generator, a value like `#ggg` now shows an "Invalid hex color" error instead of a broken palette. The Radium button is the exception: it falls back to red when no valid colour is given, as before. On Build Color Palette, non-hex values such as `red` are shown unchanged instead of grey.
- **A palette size of 1 works** (`color-palette-generator` Defect 2). Setting the count to 1 on Build Palette Generator or the Demo page no longer crashes the Perceptual generator or returns `#NaNNaNNaN`.
- **Color wheel output is always valid hex** (`color-wheel` Defect 1), even for out-of-range saturation or brightness.
