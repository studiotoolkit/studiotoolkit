# Changelog

All notable changes to `@studiotoolkit/color-from-image` are documented here.

## [1.1.2] — Unreleased

### Dependencies

- `typescript` 6.0.3 → **7.0.2** (the build compiler)
- `vite` 8.3.6 → **8.4.4**. This fixes a critical Vite advisory ([GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)) where a dev server exposed to the network allowed remote code execution
- `@vitejs/plugin-react` 6.2.1 → 6.3.1
- `@types/react` 19.3.0 → 19.3.4

No change for users: these are development dependencies only. The published JavaScript API is unchanged, and the generated type definitions (`.d.ts`) were compared with TypeScript 6 output and are identical.
