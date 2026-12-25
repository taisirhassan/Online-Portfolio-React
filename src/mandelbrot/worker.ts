import { drawRow, HEIGHT, PASSES, WIDTH, type View } from './chip.ts';

export interface Progress {
  /** The view this is a picture of */
  view: View;
  /** A colour index for every point */
  picture: Uint8Array;
  clocks: number;
  done: boolean;
}

/** How long to draw before showing what's there and checking for a newer view, in ms */
const TURN = 40;

const picture = new Uint8Array(WIDTH * HEIGHT);
let wanted: View | null = null;
let drawing = false;

const pause = () => new Promise((resolve) => setTimeout(resolve));

/** Coarse to fine over whatever was there, as the chip does it. Stops when a newer view comes in, but
    like the chip, not before the first pass is complete. Until then the picture still has parts of
    the last one in it, so it isn't sent */
const draw = async (view: View) => {
  let clocks = 0;
  let turn = performance.now();
  const report = (done: boolean) =>
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker has only its page
    self.postMessage({ view, picture, clocks, done } satisfies Progress);
  for (const size of PASSES) {
    for (let row = 0; row < HEIGHT; row += size) {
      clocks += drawRow(picture, view, size, row);
      if (performance.now() - turn < TURN) continue;
      if (size !== PASSES[0]) report(false);
      // oxlint-disable-next-line no-await-in-loop -- lets a newer view in
      await pause();
      if (wanted !== view && size !== PASSES[0]) return;
      turn = performance.now();
    }
    if (size === PASSES[0]) report(false);
  }
  report(true);
};

/** Draws whatever is wanted by then, until nothing newer has come in */
const run = async (view: View) => {
  drawing = true;
  let next: View | null = view;
  while (next) {
    const current: View = next;
    // oxlint-disable-next-line no-await-in-loop -- one picture at a time
    await draw(current);
    next = wanted === current ? null : wanted;
  }
  drawing = false;
};

self.addEventListener('message', (event: MessageEvent<View>) => {
  wanted = event.data;
  if (!drawing) void run(wanted);
});
