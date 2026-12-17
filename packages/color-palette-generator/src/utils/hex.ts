/**
 * Shared hex-colour parsing for every generator.
 *
 * All public entry points must parse hex input through these helpers so that
 * "#rgb", "#rrggbb", "rgb", "rrggbb" (case-insensitive, "#" optional) are
 * treated identically, and anything else fails loudly instead of producing
 * NaN or silently shifted channels. See Issue #1.
 */

const SHORT_HEX = /^[0-9a-f]{3}$/;
const LONG_HEX = /^[0-9a-f]{6}$/;

/**
 * Normalise any CSS hex string to a lowercase "#rrggbb" string.
 * @throws TypeError  if `raw` is not a string
 * @throws RangeError if `raw` is not a 3- or 6-digit hex colour
 */
export const normaliseHex = (raw: string): string => {
  if (typeof raw !== "string") {
    throw new TypeError(
      `Color must be a string, got ${typeof raw}: ${JSON.stringify(raw)}`,
    );
  }
  const h = raw.trim().replace(/^#/, "").toLowerCase();
  if (SHORT_HEX.test(h)) {
    return "#" + h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  if (LONG_HEX.test(h)) {
    return "#" + h;
  }
  throw new RangeError(
    `Invalid hex color: "${raw}" — expected "#rgb" or "#rrggbb"`,
  );
};

/** Returns true when `raw` is a hex colour `normaliseHex` accepts. */
export const isValidHex = (raw: unknown): raw is string => {
  if (typeof raw !== "string") return false;
  const h = raw.trim().replace(/^#/, "").toLowerCase();
  return SHORT_HEX.test(h) || LONG_HEX.test(h);
};

/** Parses any accepted hex string to `{ r, g, b }` channels in 0–1. */
export const hexToRgb01 = (raw: string): { r: number; g: number; b: number } => {
  const hex = normaliseHex(raw);
  return {
    r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255,
    b: parseInt(hex.slice(5, 7), 16) / 255,
  };
};
