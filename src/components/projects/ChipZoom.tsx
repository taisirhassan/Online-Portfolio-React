import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

// 19 frames read off the chip's VGA pins in simulation, stacked top to bottom. Each one is the
// middle of the last at twice the zoom
const FRAMES = '/projects/mandelbrot.webp';
const STEPS = 18;
const WIDTH = 320;
const HEIGHT = 240;
const SECONDS_PER_STEP = 0.7;

const magnification = (zoom: number) => `${Math.round(2 ** zoom).toLocaleString('en-US')}×`;

/** Grows one frame while the next fades in over its middle, so 19 stills read as a single zoom */
const draw = (canvas: HTMLCanvasElement, frames: HTMLImageElement, zoom: number) => {
  const context = canvas.getContext('2d');
  if (!context) return;
  const drawFrame = (index: number, scale: number, alpha: number) => {
    const width = canvas.width * scale;
    const height = canvas.height * scale;
    context.globalAlpha = alpha;
    context.drawImage(
      frames,
      0,
      index * HEIGHT,
      WIDTH,
      HEIGHT,
      (canvas.width - width) / 2,
      (canvas.height - height) / 2,
      width,
      height,
    );
  };
  const frame = Math.min(Math.floor(zoom), STEPS);
  const between = zoom - frame;
  drawFrame(frame, 2 ** between, 1);
  if (between > 0) drawFrame(frame + 1, 2 ** (between - 1), between);
};

/** The Mandelbrot chip's picture. It zooms in by itself once, then the slider takes over */
const ChipZoom = () => {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [frames, setFrames] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);

  // Downloads the frames when they're about to be seen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry?.isIntersecting ?? false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || frames) return;
    const image = new Image();
    image.addEventListener('load', () => {
      setFrames(image);
      setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    });
    image.src = FRAMES;
  }, [visible, frames]);

  useEffect(() => {
    if (canvas.current && frames) draw(canvas.current, frames, zoom);
  }, [frames, zoom]);

  const running = playing && visible;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let request = requestAnimationFrame(function step(now) {
      const elapsed = Math.min(now - last, 100) / 1000;
      last = now;
      setZoom((z) => Math.min(z + elapsed / SECONDS_PER_STEP, STEPS));
      request = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(request);
  }, [running]);

  const done = zoom >= STEPS;
  const toggle = () => {
    if (done) setZoom(0);
    setPlaying(done || !playing);
  };
  const Icon = playing && !done ? Pause : Play;

  return (
    <div ref={root} className="relative size-full bg-black">
      <canvas
        ref={canvas}
        width={WIDTH * 3}
        height={HEIGHT * 3}
        role="img"
        aria-label="The Mandelbrot set as the chip draws it, from the whole set down to a tiny copy hidden inside it"
        className="size-full"
      />
      <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-full bg-paper pr-5 text-[0.95rem]">
        <button
          type="button"
          aria-label={playing && !done ? 'Pause the zoom' : 'Play the zoom'}
          onClick={toggle}
          className="grid size-11 shrink-0 place-items-center rounded-full"
        >
          <Icon size={18} aria-hidden="true" />
        </button>
        <input
          type="range"
          aria-label="Zoom"
          aria-valuetext={magnification(zoom)}
          min={0}
          max={STEPS}
          step="any"
          value={zoom}
          onChange={(e) => {
            setPlaying(false);
            setZoom(e.target.valueAsNumber);
          }}
          className="h-11 min-w-0 flex-1 accent-ink"
        />
        <span className="w-[8ch] shrink-0 text-right tabular-nums">{magnification(zoom)}</span>
      </div>
    </div>
  );
};

export default ChipZoom;
