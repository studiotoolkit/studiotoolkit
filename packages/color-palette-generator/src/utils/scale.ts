/**
 * Position of item `i` in an evenly spread scale of `n` items, from 0 to 1.
 *
 * A one-item scale (`n <= 1`) returns 0, its starting point, instead of
 * dividing 0 by 0 and producing NaN. See Defect 2.
 */
export const scaleT = (i: number, n: number): number =>
  n <= 1 ? 0 : i / (n - 1);
