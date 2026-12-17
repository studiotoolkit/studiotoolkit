# Changelog

All notable changes to `@studiotoolkit/color-wheel` are documented here.

## [1.1.2] — Unreleased

### Fixed

- **Out-of-range `saturation` or `brightness` produced invalid colours (Defect 1).**
  Values outside 0–100, even slightly (`100.4`), or `NaN`, produced strings that aren't valid hex colours, such as `#13f-40-40` or `#NaNNaNNaN`, in the palette passed to `onColorsChange`. Negative saturation produced a valid but wrong colour.
  `saturation` and `brightness` are now clamped to 0–100, both on first render and when the props change. `NaN` falls back to the defaults (saturation 100, brightness 50). Every palette colour is now a valid `#rrggbb` string, and the wheel drawing uses the same clamped values.

### Added

- Regression tests for out-of-range, fractional, infinite and `NaN` values of `saturation` and `brightness` across every harmony mode.
