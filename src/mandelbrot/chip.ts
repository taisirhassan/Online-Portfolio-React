// The arithmetic of the Mandelbrot chip, bit for bit: point_engine.sv, colour_index.sv, palette.sv
// and the coordinates from renderer.sv. A coordinate is a whole number of steps of 2^-fraction

export const WIDTH = 320;
export const HEIGHT = 240;

/** Fraction bits the chip's Verilog can be built with. The real one uses 25 */
export const FORMATS = [21, 25, 29] as const;
export type Format = (typeof FORMATS)[number];

export interface View {
  fraction: Format;
  /** Whole steps of 2^-fraction */
  x: number;
  y: number;
  zoom: number;
}

export const sameView = (a: View, b: View) =>
  a.fraction === b.fraction && a.x === b.x && a.y === b.y && a.zoom === b.zoom;

/** At this zoom, neighbouring points are a single step apart */
export const maxZoom = (fraction: Format) => fraction - 7;

/** Deeper views get more iterations before a point counts as inside */
const iterationLimit = (zoom: number) => (zoom < 4 ? 128 : zoom < 8 ? 256 : 1024);

/** A spiral near -0.743644 + 0.131826i, kept in the chip to 29 bits */
const HOME = { x: -399_240_768, y: 70_773_488 };

export const homeView = (fraction: Format): View => ({
  fraction,
  x: Math.floor(HOME.x / 2 ** (29 - fraction)),
  y: Math.floor(HOME.y / 2 ** (29 - fraction)),
  zoom: 0,
});

/** The view after moving by some points, then zooming. The centre can't leave [-2, 2) */
export const move = (view: View, right: number, down: number, zoomBy = 0): View => {
  const spacing = 2 ** (maxZoom(view.fraction) - view.zoom);
  const edge = 2 ** (view.fraction + 1);
  const inside = (at: number, from: number) => (at >= -edge && at < edge ? at : from);
  return {
    ...view,
    x: inside(view.x + right * spacing, view.x),
    y: inside(view.y + down * spacing, view.y),
    zoom: Math.min(Math.max(view.zoom + zoomBy, 0), maxZoom(view.fraction)),
  };
};

/** The same place in another number format, as closely as that one can name it */
export const withFormat = (view: View, fraction: Format): View => {
  const steps = 2 ** (fraction - view.fraction);
  return {
    fraction,
    x: Math.floor(view.x * steps),
    y: Math.floor(view.y * steps),
    zoom: Math.min(view.zoom, maxZoom(fraction)),
  };
};

/** a * b / 2^shift to the nearest whole number. The full product has more bits than a double can
    hold, so it's done in two halves, each exact */
const multiply = (a: number, b: number, shift: number) => {
  const high = Math.floor(b / 65_536);
  const low = a * (b - high * 65_536) + 2 ** (shift - 1);
  return Math.floor((a * high + Math.floor(low / 65_536)) / 2 ** (shift - 16));
};

interface Point {
  escaped: boolean;
  /** Iterations finished before the one that escaped */
  count: number;
  /** How long the chip's engine is busy with it */
  clocks: number;
}

/** The chip multiplies by four bits per clock, then adds c in one more. An iteration does both twice */
const clocksPerIteration = (fraction: Format) => 2 * ((fraction + 3) / 4 + 1);

/** Iterates z² + c from zero until it leaves [-2, 2) in either direction, returns to exactly where
    it has been, or runs out of iterations */
const iterate = (cx: number, cy: number, fraction: Format, limit: number): Point => {
  const edge = 2 ** (fraction + 1);
  const clocks = clocksPerIteration(fraction);
  let x = 0;
  let y = 0;
  let savedX = 0;
  let savedY = 0;
  for (let count = 0; count < limit; count++) {
    if (count > 0 && x === savedX && y === savedY) {
      return { escaped: false, count, clocks: count * clocks + 1 };
    }
    if ((count & (count - 1)) === 0) {
      savedX = x;
      savedY = y;
    }
    const nextX = multiply(x + y, x - y, fraction) + cx;
    if (nextX < -edge || nextX >= edge) {
      return { escaped: true, count, clocks: (count + 0.5) * clocks };
    }
    // One bit less, which doubles it
    const nextY = multiply(x, y, fraction - 1) + cy;
    if (nextY < -edge || nextY >= edge) {
      return { escaped: true, count, clocks: (count + 1) * clocks };
    }
    x = nextX;
    y = nextY;
  }
  return { escaped: false, count: limit, clocks: limit * clocks };
};

/** One of 15 colours in a loop, or 0 for points that never escaped. From 16 on, each doubling of
    the count goes through eight of them */
const colourIndex = ({ escaped, count }: Point) => {
  if (!escaped) return 0;
  let step = count;
  if (count >= 16) {
    const doublings = 31 - Math.clz32(count) - 3;
    step = (doublings + 1) * 8 + ((count >> doublings) & 7);
  }
  return ((step - 1 + 15) % 15) + 1;
};

/** Each pass draws a point for every 8th, 4th, 2nd and finally every place, as a block that size */
export const PASSES = [8, 4, 2, 1] as const;

/** Draws one row of a pass into `picture`, which holds a colour index for every point. Returns the
    clocks the chip's engine needs for it */
export const drawRow = (picture: Uint8Array, view: View, size: number, row: number) => {
  const { fraction, zoom } = view;
  const spacing = 2 ** (maxZoom(fraction) - zoom);
  const limit = iterationLimit(zoom);
  const y = view.y + (row - HEIGHT / 2) * spacing;
  let clocks = 0;
  for (let column = 0; column < WIDTH; column += size) {
    const point = iterate(view.x + (column - WIDTH / 2) * spacing, y, fraction, limit);
    clocks += point.clocks;
    const colour = colourIndex(point);
    for (let line = row; line < row + size; line++) {
      picture.fill(colour, line * WIDTH + column, line * WIDTH + column + size);
    }
  }
  return clocks;
};

type Colour = [red: number, green: number, blue: number];

const COLOURS = [
  0x000, 0x001, 0x002, 0x013, 0x023, 0x133, 0x233, 0x333, 0x332, 0x331, 0x320, 0x310, 0x300, 0x200,
  0x100, 0x101,
].map((rgb): Colour => [(rgb >> 8) * 85, ((rgb >> 4) & 3) * 85, (rgb & 3) * 85]);

/** Changing palette never needs a redraw */
export const PALETTES: Colour[][] = [
  COLOURS,
  COLOURS.map(([r, g, b]) => [b, g, r]),
  COLOURS.map(([r, g, b]) => [g, r, b]),
  COLOURS.map(([, g]) => [g, g, g]),
];
