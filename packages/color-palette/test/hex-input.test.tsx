/**
 * Regression tests for color-palette Defect 1:
 *   short hex (#abc) and #-less hex render wrong swatch colours.
 *
 * See documents/color-palette-defect-1.md.
 *
 * Expected: "#abc", "#aabbcc", "aabbcc", "#ABC" render identically
 * (CSS Color 4 shorthand rules). Invalid colours are rendered unchanged
 * (not collapsed to grey) and logged with console.warn.
 */
import { render } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import ColorPalette from '../src/ColorPalette';

/** Normalise a CSS colour the same way jsdom does for inline styles. */
const css = (color: string): string => {
  const el = document.createElement('div');
  el.style.background = color;
  return el.style.background;
};

/** Background of every table colour cell, row by row. */
const tableCells = (
  colors: string[],
  props: Partial<React.ComponentProps<typeof ColorPalette>> = {},
): string[] => {
  const { container } = render(
    <ColorPalette
      paletteData={{ test: colors }}
      displayType="table"
      displayHexcode={false}
      {...props}
    />,
  );
  return Array.from(container.querySelectorAll<HTMLElement>('td.color-cell')).map(
    (td) => td.style.background,
  );
};

/** Background of every band (or the single swatch) in swatch layout. */
const swatchBands = (
  hex: string,
  props: Partial<React.ComponentProps<typeof ColorPalette>> = {},
): string[] => {
  const { container } = render(
    <ColorPalette
      paletteData={{ test: [hex] }}
      displayType="square"
      displayHexcode={false}
      {...props}
    />,
  );
  const swatch = container.querySelector<HTMLElement>('.swatchBox > div')!;
  const bands = Array.from(swatch.querySelectorAll<HTMLElement>(':scope > div'));
  return bands.length > 0
    ? bands.map((b) => b.style.background)
    : [swatch.style.background];
};

const EQUIVALENTS: Array<[label: string, input: string]> = [
  ['#rgb shorthand', '#abc'],
  ['#-less rrggbb', 'aabbcc'],
  ['#-less rgb', 'abc'],
  ['uppercase #RGB', '#ABC'],
  ['uppercase #RRGGBB', '#AABBCC'],
];
const CANONICAL = '#aabbcc';

afterEach(() => {
  vi.restoreAllMocks();
});

// ─────────────────────────────────────────────────────────────
// Control: canonical #rrggbb input already renders correctly
// ─────────────────────────────────────────────────────────────

describe('control: canonical #rrggbb input', () => {
  it('#aabbcc at sat 50 / bri 50 renders #407fbf', () => {
    expect(tableCells([CANONICAL], { saturation1: 50, brightness1: 50 })).toEqual([
      css('#407fbf'),
    ]);
  });

  it('#3366cc at sat 50 / bri 50 renders #406abf', () => {
    expect(tableCells(['#3366cc'], { saturation1: 50, brightness1: 50 })).toEqual([
      css('#406abf'),
    ]);
  });

  it('hex labels show the original value as given', () => {
    const { container } = render(
      <ColorPalette paletteData={{ test: ['#abc'] }} displayType="table" />,
    );
    expect(container.querySelector('td.hex-cell')?.textContent).toBe('#abc');
  });
});

// ─────────────────────────────────────────────────────────────
// Exact cases from the defect report
// ─────────────────────────────────────────────────────────────

describe('Defect 1 repro (table, parts=1, sat 50 / bri 50)', () => {
  const props = { parts: 1 as const, saturation1: 50, brightness1: 50 };

  it.each([
    ['#abc', '#407fbf'],
    ['aabbcc', '#407fbf'],
    ['#36c', '#406abf'],
    ['3366cc', '#406abf'],
  ])('%s renders %s', (input, expected) => {
    expect(tableCells([input], props)).toEqual([css(expected)]);
  });

  it.each(['#abc', '#36c'])('%s is not black at sat 100 / bri 50', (input) => {
    expect(tableCells([input], { saturation1: 100, brightness1: 50 })).not.toEqual([
      css('#000000'),
    ]);
  });
});

// ─────────────────────────────────────────────────────────────
// Every spelling renders the same as #aabbcc, in every layout
// ─────────────────────────────────────────────────────────────

describe.each(EQUIVALENTS)('%s (%s) renders the same as #aabbcc', (_label, input) => {
  it('table, parts=1', () => {
    expect(tableCells([input], { parts: 1 })).toEqual(tableCells([CANONICAL], { parts: 1 }));
  });

  it('table, parts=2 with different sat/bri per band', () => {
    const props = { parts: 2 as const, saturation1: 80, brightness1: 30, saturation2: 20, brightness2: 70 };
    expect(tableCells([input], props)).toEqual(tableCells([CANONICAL], props));
  });

  it.each(['square', 'circle', 'triangle', 'block'] as const)(
    'swatch layout %s, parts=1',
    (displayType) => {
      expect(swatchBands(input, { displayType, parts: 1 })).toEqual(
        swatchBands(CANONICAL, { displayType, parts: 1 }),
      );
    },
  );

  it('swatch layout, parts=2', () => {
    expect(swatchBands(input, { parts: 2 })).toEqual(swatchBands(CANONICAL, { parts: 2 }));
  });

  it('swatch layout, parts=3: the two adjusted bands match #aabbcc', () => {
    expect(swatchBands(input, { parts: 3 }).slice(0, 2)).toEqual(
      swatchBands(CANONICAL, { parts: 3 }).slice(0, 2),
    );
  });
});

describe('mixed palette', () => {
  it('shorthand and full forms in one palette render pairwise identical', () => {
    const cells = tableCells(['#f80', '#ff8800', '#0a0', '00aa00'], { parts: 1 });
    expect(cells[0]).toBe(cells[1]);
    expect(cells[2]).toBe(cells[3]);
  });
});

// ─────────────────────────────────────────────────────────────
// Invalid input: render unchanged + warn, never collapse to grey
// ─────────────────────────────────────────────────────────────

describe('invalid colour input', () => {
  it.each(['red', 'rebeccapurple', 'rgb(10, 20, 30)'])(
    '%s is rendered unchanged, not as grey',
    (bad) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      expect(tableCells([bad], { parts: 1 })).toEqual([css(bad)]);
    },
  );

  // Values not rendered by any earlier test: warnings are logged once per value.
  it.each(['#ggg', '#12345', 'not-a-colour'])('%s logs a console warning', (bad) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    tableCells([bad], { parts: 1 });
    expect(warn).toHaveBeenCalled();
  });

  it('warns only once for the same invalid value across re-renders', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    tableCells(['#xyzxyz'], { parts: 2 });
    tableCells(['#xyzxyz'], { parts: 2 });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it.each(['#ggg', '#12345'])('%s does not throw during render', (bad) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => tableCells([bad], { parts: 2 })).not.toThrow();
  });
});
