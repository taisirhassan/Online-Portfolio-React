import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { cn } from 'tailwind-variants';

import { HEIGHT, homeView, move, PALETTES, sameView, WIDTH, type View } from '#/mandelbrot/chip.ts';
import { centre, drawingTime, gap, magnification } from '#/mandelbrot/facts.ts';
import { useChip } from '#/mandelbrot/useChip.ts';

import ChipControls from './ChipControls.tsx';

const paint = (canvas: HTMLCanvasElement, picture: Uint8Array, palette: number) => {
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(WIDTH, HEIGHT);
  // Whole pixels at a time: alpha, blue, green, red from the top byte down
  const colours = PALETTES[palette]!.map(([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r);
  new Uint32Array(image.data.buffer).set(Uint32Array.from(picture, (index) => colours[index]!));
  context.putImageData(image, 0, 0);
};

/** Which of `count` points something `at` this share of the way along is on, from the middle one */
const pointAt = (at: number, count: number) =>
  Math.min(Math.max(Math.floor(at * count), 0), count - 1) - count / 2;

/** The Mandelbrot chip, worked out by the browser with the chip's own arithmetic */
const ChipExplorer = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState(() => homeView(25));
  const [palette, setPalette] = useState(0);
  const { drawing, failed } = useChip(view);

  useEffect(() => {
    if (canvas.current && drawing) paint(canvas.current, drawing.picture, palette);
  }, [drawing, palette]);

  /** Goes to another view, unless it's the same one, which would only draw it again */
  const go = (next: (view: View) => View) =>
    setView((v) => {
      const to = next(v);
      return sameView(to, v) ? v : to;
    });

  // Clicks come in whole pixels, which can be a point off. Letting go of the pointer is exact
  const released = useRef<{ clientX: number; clientY: number } | null>(null);
  const zoomTo = (event: MouseEvent<HTMLButtonElement>) => {
    // Pressed with a key, so there's no point to go to
    if (!event.detail) return go((v) => move(v, 0, 0, 1));
    const { clientX, clientY } = released.current ?? event;
    const box = event.currentTarget.getBoundingClientRect();
    const right = pointAt((clientX - box.left) / box.width, WIDTH);
    const down = pointAt((clientY - box.top) / box.height, HEIGHT);
    go((v) => move(v, right, down, 1));
  };

  const steps = gap(view);
  const scale = magnification(view);
  const time = drawing?.done ? drawingTime(drawing.clocks) : null;
  const facts = [
    { name: 'Scale', value: scale },
    { name: 'Gap (steps)', value: steps.toLocaleString('en-US') },
    { name: 'Est. time', value: time ?? '…' },
  ];

  return (
    <div className="overflow-clip rounded-2xl bg-raised">
      <button
        type="button"
        disabled={failed}
        onPointerDown={() => {
          released.current = null;
        }}
        onPointerUp={({ clientX, clientY }) => {
          released.current = { clientX, clientY };
        }}
        onClick={zoomTo}
        className={cn(
          'relative block aspect-4/3 w-full bg-black -outline-offset-4 focus-visible:outline-white',
          // At the deepest zoom a click still goes there
          !failed && (steps > 1 ? 'cursor-zoom-in' : 'cursor-crosshair'),
        )}
      >
        {/* The first picture, until the browser has drawn its own */}
        <img
          src="/media/mandelbrot-pass-1.png"
          alt="Mandelbrot set in bands of colour around a black centre"
          width={WIDTH}
          height={HEIGHT}
          className="absolute inset-0 size-full [image-rendering:pixelated]"
        />
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          className="absolute inset-0 size-full [image-rendering:pixelated]"
        />
        <span className="sr-only">. Zoom in 2×</span>
      </button>

      {failed ? (
        <p className="p-4 sm:p-5">
          Only a still image is available. Reload the page to try the explorer again.
        </p>
      ) : (
        <div className="p-4 sm:p-5">
          <ChipControls
            view={view}
            go={go}
            onNextPalette={() => setPalette((p) => (p + 1) % PALETTES.length)}
          />
          <dl className="mt-4 grid grid-cols-2 gap-x-2 gap-y-3 min-[22rem]:grid-cols-3 sm:gap-x-4">
            {facts.map(({ name, value }) => (
              <div key={name} className="flex flex-col">
                <dt className="text-[0.9rem] text-soft">{name}</dt>
                <dd className="mt-auto font-medium tabular-nums sm:text-[1.15rem]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[0.9rem] text-soft tabular-nums">Centre at {centre(view)}</p>
          <p aria-live="polite" className="sr-only">
            {time && `View ready at ${scale} magnification. Estimated chip time ${time}.`}
          </p>
        </div>
      )}
    </div>
  );
};

export default ChipExplorer;
