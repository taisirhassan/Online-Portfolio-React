import { createFileRoute } from '@tanstack/react-router';

import CaseStudy, { Part } from '#/components/case-study/CaseStudy.tsx';
import ChipExplorer from '#/components/projects/ChipExplorer.tsx';
import { HEIGHT, PASSES, WIDTH } from '#/mandelbrot/chip.ts';

/** One iteration, in clocks */
const iteration = [
  { id: 'x', what: 'x² − y²', clocks: 7 },
  { id: 'x-add', what: '+c', clocks: 1 },
  { id: 'y', what: '2xy', clocks: 7 },
  { id: 'y-add', what: '+c', clocks: 1 },
];

const Iteration = () => (
  <figure className="rounded-2xl bg-raised p-5 sm:p-6">
    <figcaption className="mb-4 text-[0.95rem] text-soft">One iteration takes 16 clocks</figcaption>
    <ol className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-x-0.5 gap-y-2">
      {iteration.map(({ id, what, clocks }) => (
        <li
          key={id}
          className="grid grid-cols-subgrid gap-y-2"
          style={{ gridColumn: `span ${clocks}` }}
        >
          {Array.from({ length: clocks }, (_, clock) => (
            <span
              key={clock}
              aria-hidden="true"
              className={`h-10 rounded-[3px] ${clocks === 1 ? 'bg-mark' : 'bg-ink'}`}
            />
          ))}
          <span className="col-span-full max-sm:text-[0.85rem]">
            {what}
            <span className="sr-only">
              , {clocks} {clocks === 1 ? 'clock' : 'clocks'}
            </span>
          </span>
        </li>
      ))}
    </ol>
  </figure>
);

const Sharpening = () => (
  <ol className="grid grid-cols-2 gap-3 sm:gap-4">
    {PASSES.map((size) => (
      <li key={size}>
        <img
          src={`/media/mandelbrot-pass-${size}.png`}
          alt=""
          width={WIDTH}
          height={HEIGHT}
          loading="lazy"
          decoding="async"
          className="w-full rounded-lg [image-rendering:pixelated]"
        />
        <p className="mt-2 text-[0.95rem] text-soft">
          {size === 1 ? 'Every point' : `Blocks of ${size} by ${size}`}
        </p>
      </li>
    ))}
  </ol>
);

const MandelbrotPage = () => (
  <CaseStudy
    path="/projects/mandelbrot"
    lead="A partner and I designed a chip that draws the Mandelbrot set. This is the same arithmetic, running in your browser. Click the picture to zoom in."
    figure={<ChipExplorer />}
    wide
  >
    <Part title="Running out of numbers">
      <p>
        The chip stores a coordinate in 28 bits. After 18 zooms, neighbouring points are one step
        apart, and there’s nothing in between. Try 24 bits and the zoom stops at 16,384×. With 32
        bits it goes on to 4,194,304×.
      </p>
    </Part>

    <Part title="One small multiplier">
      <p>
        Each point is a loop that squares a complex number and adds a constant, up to 1,024 times.
        The chip has a single multiplier, which works through four bits per clock.
      </p>
      <Iteration />
    </Part>

    <Part title="Rough first, then sharp">
      <p>
        A finished picture takes from 1.3 seconds at the start to 10.8 seconds at the deepest zoom
        on the way to the spiral. So the chip draws in four passes, and a rough picture appears
        within 0.2 seconds.
      </p>
      <Sharpening />
    </Part>

    <Part title="Checking it">
      <p>
        The picture at the top matches the chip’s simulated video output at all 19 zoom levels,
        pixel for pixel.
      </p>
    </Part>

    <Part title="What’s left">
      <p>
        So far the design has only run in simulation. The layout, final timing and a test on a real
        board are still to do.
      </p>
    </Part>
  </CaseStudy>
);

export const Route = createFileRoute('/projects/mandelbrot')({
  component: MandelbrotPage,
});
