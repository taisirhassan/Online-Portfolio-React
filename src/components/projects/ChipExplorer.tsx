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
/** Getting four passes of points into the screen's memory adds this many seconds in simulation,
    at the home view and at the deepest one alike */
const WRITING = 0.2;
/** The chip moves this many points at a time */
const PAN = 16;

/** The chip's eight input switches, grouped by what they do. Palette is handled on its own */
const switches: { label: string; icon: LucideIcon; next: (view: View) => View }[][] = [
  [
    { label: 'Zoom in', icon: Plus, next: (view) => move(view, 0, 0, 1) },
    { label: 'Zoom out', icon: Minus, next: (view) => move(view, 0, 0, -1) },
  ],
  [
    { label: 'Move left', icon: ArrowLeft, next: (view) => move(view, -PAN, 0) },
    { label: 'Move right', icon: ArrowRight, next: (view) => move(view, PAN, 0) },
    { label: 'Move up', icon: ArrowUp, next: (view) => move(view, 0, -PAN) },
    { label: 'Move down', icon: ArrowDown, next: (view) => move(view, 0, PAN) },
  ],
  [{ label: 'Back to the start', icon: House, next: (view) => homeView(view.fraction) }],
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
  const colours = PALETTES[palette]!;
  picture.forEach((index, i) => {
    image.data.set(colours[index]!, i * 4);
    image.data[i * 4 + 3] = 255;
  });
  context.putImageData(image, 0, 0);
};

const same = (a: View, b: View) =>
  a.fraction === b.fraction && a.x === b.x && a.y === b.y && a.zoom === b.zoom;

const signed = (value: number, digits: number) => value.toFixed(digits).replace('-', '−');

/** As many digits as it takes to tell neighbouring points apart */
const place = ({ x, y, fraction, zoom }: View) => {
  const digits = Math.ceil((zoom + 7) * Math.log10(2));
  const imaginary = Math.abs(y / 2 ** fraction).toFixed(digits);
  return `${signed(x / 2 ** fraction, digits)} ${y < 0 ? '−' : '+'} ${imaginary}i`;
};

/** The Mandelbrot chip, worked out by the browser with the chip's own arithmetic */
const ChipExplorer = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const worker = useRef<Worker>(null);
  const [view, setView] = useState(() => homeView(25));
  const [palette, setPalette] = useState(0);
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    const drawing = new Worker(new URL('../../mandelbrot/worker.ts', import.meta.url), {
      type: 'module',
    });
    drawing.addEventListener('message', (event: MessageEvent<Progress>) => {
      setProgress(event.data);
    });
    worker.current = drawing;
    return () => drawing.terminate();
  }, []);
  useEffect(() => worker.current?.postMessage(view), [view]);
  useEffect(() => {
    if (canvas.current && progress) paint(canvas.current, progress.picture, palette);
  }, [progress, palette]);

  const zoomTo = (event: MouseEvent<HTMLButtonElement>) => {
    // Pressed with a key, so there's no point to go to
    if (!event.detail) return setView((v) => move(v, 0, 0, 1));
    const box = event.currentTarget.getBoundingClientRect();
    const right = Math.round(((event.clientX - box.left) / box.width - 0.5) * WIDTH);
    const down = Math.round(((event.clientY - box.top) / box.height - 0.5) * HEIGHT);
    setView((v) => move(v, right, down, 1));
  };

  const deepest = maxZoom(view.fraction);
  const steps = 2 ** (deepest - view.zoom);
  const current = progress && same(progress.view, view) ? progress : null;
  const facts = [
    { name: 'Zoom', value: `${(2 ** view.zoom).toLocaleString('en-US')}×` },
    { name: 'Steps apart', value: steps.toLocaleString('en-US') },
    {
      name: 'Time on chip',
      value: current?.done ? `${(current.clocks / CLOCK + WRITING).toFixed(1)} s` : '…',
    },
  ];

  return (
    <div className="overflow-clip rounded-2xl bg-raised">
      <button
        type="button"
        onClick={zoomTo}
        className="relative block aspect-4/3 w-full cursor-zoom-in bg-black -outline-offset-4 focus-visible:outline-white"
      >
        {/* The first picture, until the browser has drawn its own */}
        <img
          src="/media/mandelbrot-pass-1.png"
          alt="The Mandelbrot set as the chip draws it"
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
        <span className="sr-only">. Zoom in</span>
      </button>

      <div className="p-4 sm:p-5">
        <div role="group" aria-label="The chip’s switches" className="flex flex-wrap gap-2">
          {switches.map((group, i) => (
            <div key={group[0]!.label} className="flex rounded-full bg-paper">
              {group.map(({ label, icon, next }) => (
                <Switch
                  key={label}
                  label={label}
                  icon={icon}
                  stuck={same(next(view), view)}
                  onPress={() => setView(next)}
                />
              ))}
              {i === switches.length - 1 && (
                <Switch
                  label="Next colours"
                  icon={Palette}
                  onPress={() => setPalette((p) => (p + 1) % PALETTES.length)}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span id="number-format">Each coordinate has</span>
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
                onClick={() => setView((v) => withFormat(v, fraction))}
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
        <dl className="mt-4 grid grid-cols-3 gap-4">
          {facts.map(({ name, value }) => (
            <div key={name} className="flex flex-col">
              <dt className="text-[0.9rem] text-soft">{name}</dt>
              <dd className="mt-auto text-[1.15rem] font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[0.9rem] text-soft tabular-nums">Centred on {place(view)}</p>
        <p aria-live="polite" className="sr-only">
          {current?.done && `Drawn at ${facts[0]!.value}`}
        </p>
      </div>
    </div>
  );
};

export default ChipExplorer;
