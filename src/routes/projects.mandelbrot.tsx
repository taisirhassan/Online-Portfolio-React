import { createFileRoute } from '@tanstack/react-router';

import CaseStudy, { Part } from '#/components/case-study/CaseStudy.tsx';
import ChipExplorer from '#/components/case-study/ChipExplorer.tsx';
import { HEIGHT, PASSES, WIDTH } from '#/mandelbrot/chip.ts';

/** One iteration, in clocks */
const iteration = [
  { id: 'x', what: 'x² − y²', clocks: 7 },
  { id: 'x-add', what: '+a', clocks: 1 },
  { id: 'y', what: '2xy', clocks: 7 },
  { id: 'y-add', what: '+b', clocks: 1 },
];

const Iteration = () => (
  <figure className="rounded-2xl bg-raised p-5 sm:p-6">
    <figcaption className="mb-4 text-[0.95rem] text-soft">
      One full iteration at 28 bits takes 16 cycles.
    </figcaption>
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
          {size === 1 ? 'Individual points' : `${size} × ${size} blocks`}
        </p>
      </li>
    ))}
  </ol>
);

const MandelbrotPage = () => (
  <CaseStudy
    path="/projects/mandelbrot"
    lead="For Waterloo’s ECE 298A, a partner and I designed a chip that draws the Mandelbrot set on a VGA display. Your browser uses the same math. Click or tap to centre the view and zoom in 2×."
    figure={<ChipExplorer />}
    wide
  >
    <Part title="A smaller Mandelbrot set">
      <p>
        Leave the view centred where it started and press the plus button 18 times. At 262,144×
        you’ll find a tiny copy of the whole set. Switch to 24 bits and you’ll see where the zoom
        stops short of it.
      </p>
      <p>
        Each button stands in for one of the chip’s eight switches. The arrows move the view and the
        house takes you back to the start. Try changing the colours, too. The chip stores a colour
        number for each point, so it can swap palettes without recalculating the picture.
      </p>
    </Part>

    <Part title="The zoom limit">
      <p>
        Zooming in halves the distance between neighbouring points. The readout shows that gap in
        the smallest steps the chip can represent. With the default 28 bits, the gap starts at
        262,144 steps. After 18 zooms it’s down to one. There’s no way to represent a point in
        between.
      </p>
      <p>
        We use fixed-point numbers, with 3 bits before the binary point and 25 after it. We can also
        build the design with 24 or 32 bits per coordinate. At 24 bits the smallest step is larger,
        so the zoom stops at 16,384×. At 32 bits it reaches 4,194,304×.
      </p>
    </Part>

    <Part title="Fitting the math on the chip">
      <p>
        TinyTapeout puts many small designs on one shared chip. A bigger multiplier would have been
        faster, but space was tight. We used one small multiplier that works through four bits per
        clock cycle.
      </p>
      <p>
        To pick a colour for a point c, we start at z = 0 and repeatedly replace z with z² + c. The
        colour depends on how long z takes to leave a square around zero. The chip stops early if it
        detects a loop. Otherwise it allows up to 128 iterations at first, then 256 and finally
        1,024 as you zoom in.
      </p>
      <p>
        With z&nbsp;=&nbsp;x&nbsp;+&nbsp;yi and c&nbsp;=&nbsp;a&nbsp;+&nbsp;bi, the real part of z²
        is x²&nbsp;−&nbsp;y². We compute it as (x&nbsp;+&nbsp;y)(x&nbsp;−&nbsp;y), so one
        multiplication does the work of two. The imaginary part, 2xy, needs one more multiplication.
        At 28 bits, each product takes seven cycles, then we spend one cycle adding a or b.
      </p>
      <Iteration />
    </Part>

    <Part title="Drawing in four passes">
      <p>
        In simulation, the first rough picture appears in 0.05 to 0.2 seconds. The chip works out
        one colour for each 8 × 8 block of points, then halves the block width and height on each
        pass. The display keeps refreshing as the details fill in.
      </p>
      <Sharpening />
      <p>
        At 50&nbsp;MHz, the simulated chip takes 1.3 seconds to finish the starting view and 10.8
        seconds after all 18 zooms at the same spot. The explorer estimates how long the chip would
        take at that speed for the view you’ve chosen.
      </p>
    </Part>

    <Part title="Matching the simulation">
      <p>
        Your browser repeats the chip’s arithmetic in software. It uses the same number format and
        rounding rules, along with the same iteration limits and colours. At the starting location
        with 28 bits, the browser matches the simulated video output pixel for pixel at all 19 zoom
        levels.
      </p>
    </Part>

    <Part title="From simulation to hardware">
      <p>
        We’ve only run the design in simulation so far. We still need to lay out the circuit and
        check that it meets timing before we can test it on a real board.
      </p>
    </Part>
  </CaseStudy>
);

export const Route = createFileRoute('/projects/mandelbrot')({
  component: MandelbrotPage,
});
