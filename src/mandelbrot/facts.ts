import { maxZoom, type View } from './chip.ts';

const CLOCK = 50e6;

/** Storing the four passes for the screen to read adds about this many seconds, whatever they show */
const WRITING = 0.17;

/** How long the chip would take for a picture its engine needs this many clocks for */
export const drawingTime = (clocks: number) => `${(clocks / CLOCK + WRITING).toFixed(1)} s`;

export const magnification = ({ zoom }: View) => `${(2 ** zoom).toLocaleString('en-US')}×`;

/** How many steps of the number format neighbouring points are apart */
export const gap = ({ fraction, zoom }: View) => 2 ** (maxZoom(fraction) - zoom);

/** The centre, with as many digits as it takes to tell neighbouring points apart */
export const centre = ({ x, y, fraction, zoom }: View) => {
  const digits = Math.ceil((zoom + 7) * Math.log10(2));
  const real = (x / 2 ** fraction).toFixed(digits).replace('-', '−');
  const imaginary = Math.abs(y / 2 ** fraction).toFixed(digits);
  return `${real} ${y < 0 ? '−' : '+'} ${imaginary}i`;
};
