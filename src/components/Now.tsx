import { Link } from '@tanstack/react-router';

import { textLink } from '#/components/ui/button.ts';

// When this page was last revised; change it along with the list below
const UPDATED = 'December 25, 2026';

const Now = () => (
  <article className="max-w-[62ch]">
    <h1 className="type-title">What I’m working on</h1>
    <p className="mt-4 text-soft">Updated {UPDATED}.</p>
    <ul className="mt-8 border-b border-line text-[1.2rem] leading-[1.45]">
      <li className="border-t border-line py-5">
        I’m working on{' '}
        <Link to="/projects/llaccel" className={textLink}>
          llaccel
        </Link>
        , a chip design and compiler for language models. So far I’ve only run it in simulation.
      </li>
      <li className="border-t border-line py-5">
        At UW ASIC, I lead a team of more than 30 students designing a chip for hashing and
        encryption.
      </li>
      <li className="border-t border-line py-5">
        I write flight software for Waterloo Rocketry and design hardware for the team’s satellite
        navigation receiver.
      </li>
      <li className="border-t border-line py-5">
        A partner and I designed a Mandelbrot chip for ECE 298A. I’m working on getting it to zoom
        in further.
      </li>
    </ul>
    <p className="mt-6 text-soft">
      I borrowed the idea for this{' '}
      <a
        href="https://nownownow.com/about"
        target="_blank"
        rel="noopener noreferrer"
        className={textLink}
      >
        now page
      </a>{' '}
      from Derek Sivers.
    </p>
  </article>
);

export default Now;
