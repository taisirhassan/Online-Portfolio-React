import { useState, type ReactNode } from 'react';
import { cn } from 'tailwind-variants';

import Render from '#/components/Render.tsx';
import SectionLink from '#/components/SectionLink.tsx';
import { button } from '#/components/ui/button.ts';
import { CONTACT_EMAIL, RESUMES } from '#/constants.ts';
import type { ModelName } from '#/data/experiences.ts';

interface Piece {
  model: ModelName;
  /** Who or what it was for; the caption under it */
  name: string;
  /** Id of the role or project it stands for */
  target: string;
  /** Share of the still's width and height the object itself takes up, so the line-up packs evenly
      and only the object reacts to the pointer */
  span: number;
  tall: number;
}

const lineup: Piece[] = [
  { model: 'cybercab', name: 'Tesla', target: 'tesla', span: 0.82, tall: 0.46 },
  { model: 'rocket', name: 'Waterloo Rocketry', target: 'rocketry', span: 0.4, tall: 0.89 },
  { model: 'satellite', name: 'Telesat', target: 'telesat', span: 0.82, tall: 0.78 },
  { model: 'vault', name: 'BitGo', target: 'bitgo', span: 0.58, tall: 0.71 },
  { model: 'shield', name: 'Microsoft', target: 'microsoft', span: 0.52, tall: 0.86 },
  { model: 'chip', name: 'llaccel', target: 'llaccel', span: 0.8, tall: 0.79 },
];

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

      {/* --unit is the width of one square still */}
      <div className="@container mx-auto max-w-[1480px] px-gutter">
        <ul
          aria-label="What I’ve worked on"
          className="flex flex-wrap justify-center [--unit:calc(100cqw/2.14)] sm:flex-nowrap sm:[--unit:calc(100cqw/3.98)]"
        >
          {lineup.map(({ model, name, target, span, tall }, i) => (
            <li
              key={model}
              className="relative h-[calc(var(--unit)*0.96+1rem)]"
              style={{ width: `calc(var(--unit) * ${span})` }}
            >
              <SectionLink
                to={target}
                {...point(model)}
                className="absolute inset-x-0 bottom-0 flex animate-set-down items-end justify-center"
                style={{
                  height: `calc(var(--unit) * ${tall} + 1rem)`,
                  animationDelay: `${120 + i * 70}ms`,
                }}
              >
                <Render
                  model={model}
                  eager
                  sizes="(min-width: 1480px) 348px, (min-width: 640px) 24vw, 43vw"
                  className={cn(
                    'pointer-events-none absolute bottom-4 left-1/2 w-(--unit) max-w-none origin-[50%_82%] -translate-x-1/2 transition-[opacity,scale] duration-500 ease-out-expo',
                    active && active !== model && 'opacity-30',
                    active === model && 'scale-[1.07]',
                  )}
                />
                <span
                  className={cn(
                    'relative text-[clamp(0.8rem,1.1vw,0.95rem)] leading-none whitespace-nowrap transition-colors duration-300',
                    active === model ? 'text-ink' : 'text-soft',
                  )}
                >
                  {name}
                </span>
              </SectionLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Hero;
