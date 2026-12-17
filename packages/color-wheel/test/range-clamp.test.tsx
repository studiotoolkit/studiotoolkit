/**
 * Regression tests for color-wheel Defect 1:
 *   out-of-range saturation / brightness produce invalid hex in the palette.
 *
 * See documents/color-wheel-defect-1.md.
 *
 * Expected: every colour passed to onColorsChange is a valid "#rrggbb".
 * saturation / brightness are clamped to 0–100; NaN falls back to the
 * defaults (saturation 100, brightness 50).
 */
import { render } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import ColorWheel from '../src/ColorWheel';
import { ThemeProvider } from '../src/ThemeContext';

const HEX6 = /^#[0-9a-f]{6}$/;

function mockCanvas() {
  const ctx = {
    clearRect: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(),
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), arc: vi.fn(),
    fill: vi.fn(), stroke: vi.fn(), closePath: vi.fn(),
    fillStyle: '', strokeStyle: '', lineWidth: 1,
  };
  HTMLCanvasElement.prototype.getContext = vi.fn(
    () => ctx as unknown as CanvasRenderingContext2D,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}

type Props = React.ComponentProps<typeof ColorWheel>;

/** Renders the wheel and returns the last palette given to onColorsChange. */
const paletteFor = (props: Props): string[] => {
  const onColorsChange = vi.fn();
  render(
    <ThemeProvider>
      <ColorWheel onColorsChange={onColorsChange} {...props} />
    </ThemeProvider>,
  );
  expect(onColorsChange).toHaveBeenCalled();
  const palette = onColorsChange.mock.calls.at(-1)![0] as Record<string, string[]>;
  return Object.values(palette).flat();
};

/** Single colour at base hue 0 (harmony mode "simple" = offset 0 only). */
const colourAt = (saturation?: number, brightness?: number): string =>
  paletteFor({ harmonyMode: 'simple', saturation, brightness })[0];

beforeEach(() => {
  mockCanvas();
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ─────────────────────────────────────────────────────────────
// Control: in-range values already work
// ─────────────────────────────────────────────────────────────

describe('control: in-range saturation / brightness', () => {
  it.each([
    [100, 50, '#ff0000'],
    [0, 50, '#808080'],
    [100, 100, '#ffffff'],
    [100, 0, '#000000'],
  ])('s=%s b=%s -> %s', (s, b, expected) => {
    expect(colourAt(s, b)).toBe(expected);
  });

  it('defaults (no props) give #ff0000', () => {
    expect(colourAt()).toBe('#ff0000');
  });
});

// ─────────────────────────────────────────────────────────────
// Exact cases from the defect report
// ─────────────────────────────────────────────────────────────

describe('Defect 1 repro: out-of-range values are clamped', () => {
  it.each([
    [150, 50, '#ff0000', 'saturation above 100'],
    [100.4, 50, '#ff0000', 'saturation just above 100'],
    [-20, 50, '#808080', 'negative saturation (grey, not cyan)'],
    [100, 120, '#ffffff', 'brightness above 100'],
    [100, -10, '#000000', 'negative brightness'],
  ])('s=%s b=%s -> %s (%s)', (s, b, expected) => {
    expect(colourAt(s, b)).toBe(expected);
  });

  it('NaN saturation falls back to default 100 -> #ff0000', () => {
    expect(colourAt(NaN, 50)).toBe('#ff0000');
  });

  it('NaN brightness falls back to default 50 -> #ff0000', () => {
    expect(colourAt(100, NaN)).toBe('#ff0000');
  });
});

// ─────────────────────────────────────────────────────────────
// Every harmony mode always outputs valid #rrggbb
// ─────────────────────────────────────────────────────────────

const MODES = ['split', 'analogous', 'complementary', 'triadic', 'square', 'simple', 'monochromatic'] as const;
const VALUES = [0, 50, 100, 100.4, 150, -20, 120, -10, 1e6, -Infinity, Infinity, NaN];

describe.each(MODES)('harmonyMode=%s', (harmonyMode) => {
  it.each(VALUES)('saturation=%s gives only valid #rrggbb', (saturation) => {
    for (const c of paletteFor({ harmonyMode, saturation })) expect(c).toMatch(HEX6);
  });

  it.each(VALUES)('brightness=%s gives only valid #rrggbb', (brightness) => {
    for (const c of paletteFor({ harmonyMode, brightness })) expect(c).toMatch(HEX6);
  });
});

// ─────────────────────────────────────────────────────────────
// Prop changes after mount are clamped too
// ─────────────────────────────────────────────────────────────

describe('prop updates after mount', () => {
  it('re-rendering with saturation=150 still gives valid, clamped output', () => {
    const onColorsChange = vi.fn();
    const ui = (saturation: number) => (
      <ThemeProvider>
        <ColorWheel harmonyMode="simple" saturation={saturation} onColorsChange={onColorsChange} />
      </ThemeProvider>
    );
    const { rerender } = render(ui(100));
    rerender(ui(150));
    const last = Object.values(onColorsChange.mock.calls.at(-1)![0] as Record<string, string[]>).flat();
    expect(last).toEqual(['#ff0000']);
  });

  it('re-rendering with brightness=-10 gives #000000', () => {
    const onColorsChange = vi.fn();
    const ui = (brightness: number) => (
      <ThemeProvider>
        <ColorWheel harmonyMode="simple" brightness={brightness} onColorsChange={onColorsChange} />
      </ThemeProvider>
    );
    const { rerender } = render(ui(50));
    rerender(ui(-10));
    const last = Object.values(onColorsChange.mock.calls.at(-1)![0] as Record<string, string[]>).flat();
    expect(last).toEqual(['#000000']);
  });
});
