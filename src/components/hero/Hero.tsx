import { useState, type ReactNode } from 'react';
import { cn } from 'tailwind-variants';

import SectionLink from '#/components/SectionLink.tsx';
import { button } from '#/components/ui/button.ts';
import { CONTACT_EMAIL, RESUMES } from '#/constants.ts';
import type { ModelName } from '#/data/experiences.ts';

import LineUp from './LineUp.tsx';

/** Pointing at a link in the text picks out its object in the line-up below, and the reverse */
const Hero = () => {
  const [active, setActive] = useState<ModelName | null>(null);

  const point = (model: ModelName) => ({
    onPointerEnter: () => setActive(model),
    onPointerLeave: () => setActive(null),
    onFocus: () => setActive(model),
    onBlur: () => setActive(null),
  });

  const link = (model: ModelName, target: string, words: ReactNode) => (
    <SectionLink
      to={target}
      {...point(model)}
      className={cn(
        'text-ink underline decoration-line decoration-[0.07em] underline-offset-[0.16em] transition-[text-decoration-color] duration-300',
        active === model && 'decoration-ink',
      )}
    >
      {words}
    </SectionLink>
  );

  return (
    <section id="top" aria-labelledby="hero-title" className="overflow-x-clip">
      <div className="mx-auto max-w-page px-gutter pt-[clamp(36px,6vh,76px)]">
        <h1 id="hero-title" className="type-hero">
          Hi, I’m Taisir Hassan.
          <br />I study computer engineering.
        </h1>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
          <p className="max-w-[56ch] flex-1 basis-[22rem] text-[1.15rem] text-soft">
            I’m in my third year at the University of Waterloo, where I write flight software for{' '}
            {link('rocket', 'rocketry', 'our rocketry team')}. If you’ve let a{' '}
            {link('cybercab', 'tesla', 'Tesla')} choose between drive and reverse, you’ve used
            AutoShift, a feature I worked on. I’ve also interned in security at{' '}
            {link('shield', 'microsoft', 'Microsoft')} and {link('vault', 'bitgo', 'BitGo')}. I
            graduate in May&nbsp;2028.
          </p>
          <div className="grid grid-cols-2 gap-2.5 max-[370px]:grid-cols-1 max-sm:w-full sm:flex sm:flex-wrap">
            <a
              href={RESUMES.software.file}
              target="_blank"
              rel="noopener noreferrer"
              className={button({ tone: 'solid', class: 'max-sm:px-3' })}
            >
              {RESUMES.software.label}
            </a>
            <a
              href={RESUMES.hardware.file}
              target="_blank"
              rel="noopener noreferrer"
              className={button({ tone: 'solid', class: 'max-sm:px-3' })}
            >
              {RESUMES.hardware.label}
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className={button({ class: 'max-sm:col-span-full' })}
            >
              Email me
            </a>
          </div>
        </div>
      </div>

      <LineUp active={active} point={point} />
    </section>
  );
};

export default Hero;
