import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  House,
  Minus,
  Palette,
  Plus,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { cn } from 'tailwind-variants';

import {
  FORMATS,
  HEIGHT,
  homeView,
  maxZoom,
  move,
  PALETTES,
  WIDTH,
  withFormat,
  type View,
} from '#/mandelbrot/chip.ts';
import type { Progress } from '#/mandelbrot/worker.ts';

const CLOCK = 50e6;
/** Storing the four passes for the screen to read adds about this many seconds, whatever they show */
const WRITING = 0.17;
/** The chip moves this many points at a time */
const PAN = 16;

/** The chip's eight input switches, grouped by what they do. Palette is handled on its own */
const switches: { label: string; icon: LucideIcon; next: (view: View) => View }[][] = [
  [
    { label: 'Zoom in 2×', icon: Plus, next: (view) => move(view, 0, 0, 1) },
    { label: 'Zoom out 2×', icon: Minus, next: (view) => move(view, 0, 0, -1) },
  ],
  [
    { label: 'Pan left', icon: ArrowLeft, next: (view) => move(view, -PAN, 0) },
    { label: 'Pan right', icon: ArrowRight, next: (view) => move(view, PAN, 0) },
    { label: 'Pan up', icon: ArrowUp, next: (view) => move(view, 0, -PAN) },
    { label: 'Pan down', icon: ArrowDown, next: (view) => move(view, 0, PAN) },
  ],
  [{ label: 'Reset view', icon: House, next: (view) => homeView(view.fraction) }],
];

interface SwitchProps {
  label: string;
  icon: LucideIcon;
  /** There's nowhere further to go. It stays focusable, so holding a key down doesn't lose its place */
  stuck?: boolean;
  onPress: () => void;
}

const Switch = ({ label, icon: Icon, stuck = false, onPress }: SwitchProps) => (
  <button
    type="button"
    aria-label={label}
    aria-disabled={stuck}
    onClick={onPress}
    className={cn(
      'grid size-9 place-items-center rounded-full transition-colors sm:size-10',
      stuck ? 'cursor-default text-soft/50' : 'hover:bg-ink hover:text-paper',
    )}
  >
    <Icon size={17} aria-hidden="true" />
  </button>
);

const paint = (canvas: HTMLCanvasElement, picture: Uint8Array, palette: number) => {
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(WIDTH, HEIGHT);
  // Whole pixels at a time: alpha, blue, green, red from the top byte down
  const colours = PALETTES[palette]!.map(([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r);
  new Uint32Array(image.data.buffer).set(Uint32Array.from(picture, (index) => colours[index]!));
  context.putImageData(image, 0, 0);
};

const same = (a: View, b: View) =>
  a.fraction === b.fraction && a.x === b.x && a.y === b.y && a.zoom === b.zoom;

/** Which of `count` points something `at` this share of the way along is on, from the middle one */
const pointAt = (at: number, count: number) =>
  Math.min(Math.max(Math.floor(at * count), 0), count - 1) - count / 2;

const signed = (value: number, digits: number) => value.toFixed(digits).replace('-', '−');

/** As many digits as it takes to tell neighbouring points apart */
const place = ({ x, y, fraction, zoom }: View) => {
  const digits = Math.ceil((zoom + 7) * Math.log10(2));
  const imaginary = Math.abs(y / 2 ** fraction).toFixed(digits);
  return `${signed(x / 2 ** fraction, digits)} ${y < 0 ? '−' : '+'} ${imaginary}i`;
};

const startWorker = () => {
  try {
    return new Worker(new URL('../../mandelbrot/worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
};

/** The Mandelbrot chip, worked out by the browser with the chip's own arithmetic */
const ChipExplorer = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const worker = useRef<Worker>(null);
  const [view, setView] = useState(() => homeView(25));
  const [palette, setPalette] = useState(0);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [failed, setFailed] = useState(false);
  // What the worker sent last may still be of the view before
  const current = progress && same(progress.view, view) ? progress : null;

  useEffect(() => {
    const drawing = startWorker();
    if (!drawing) return queueMicrotask(() => setFailed(true));
    drawing.addEventListener('message', (event: MessageEvent<Progress>) => {
      setProgress(event.data);
    });
    // It didn't download, say
    drawing.addEventListener('error', () => setFailed(true));
    worker.current = drawing;
    return () => drawing.terminate();
  }, []);
  useEffect(() => worker.current?.postMessage(view), [view]);
  useEffect(() => {
    if (canvas.current && current) paint(canvas.current, current.picture, palette);
  }, [current, palette]);

  /** Goes to another view, unless it's the same one, which would only draw it again */
  const go = (next: (view: View) => View) =>
    setView((v) => {
      const to = next(v);
      return same(to, v) ? v : to;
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

  const deepest = maxZoom(view.fraction);
  const steps = 2 ** (deepest - view.zoom);
  const facts = [
    { name: 'Scale', value: `${(2 ** view.zoom).toLocaleString('en-US')}×` },
    { name: 'Gap (steps)', value: steps.toLocaleString('en-US') },
    {
      name: 'Est. time',
      value: current?.done ? `${(current.clocks / CLOCK + WRITING).toFixed(1)} s` : '…',
    },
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
          <div role="group" aria-label="Chip controls" className="flex flex-wrap gap-2">
            {switches.map((group, i) => (
              <div key={group[0]!.label} className="flex rounded-full bg-paper">
                {group.map(({ label, icon, next }) => (
                  <Switch
                    key={label}
                    label={label}
                    icon={icon}
                    stuck={same(next(view), view)}
                    onPress={() => go(next)}
                  />
                ))}
                {i === switches.length - 1 && (
                  <Switch
                    label="Next colour palette"
                    icon={Palette}
                    onPress={() => setPalette((p) => (p + 1) % PALETTES.length)}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span id="number-format">Precision</span>
            <div
              role="group"
              aria-labelledby="number-format"
              className="flex rounded-full bg-paper p-0.5"
            >
              {FORMATS.map((fraction) => (
                <button
                  key={fraction}
                  type="button"
                  aria-pressed={view.fraction === fraction}
                  onClick={() => go((v) => withFormat(v, fraction))}
                  className={cn(
                    'min-h-9 rounded-full px-3 font-medium transition-colors',
                    view.fraction === fraction ? 'bg-ink text-paper' : 'text-soft hover:text-ink',
                  )}
                >
                  {fraction + 3} bits
                </button>
              ))}
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-2 gap-y-3 min-[22rem]:grid-cols-3 sm:gap-x-4">
            {facts.map(({ name, value }) => (
              <div key={name} className="flex flex-col">
                <dt className="text-[0.9rem] text-soft">{name}</dt>
                <dd className="mt-auto font-medium tabular-nums sm:text-[1.15rem]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[0.9rem] text-soft tabular-nums">Centre at {place(view)}</p>
          <p aria-live="polite" className="sr-only">
            {current?.done &&
              `View ready at ${facts[0]!.value} magnification. Estimated chip time ${facts[2]!.value}.`}
          </p>
        </div>
      )}
    </div>
  );
};

export default ChipExplorer;
