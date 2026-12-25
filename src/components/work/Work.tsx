import { useState } from 'react';

import Section from '#/components/Section.tsx';
import { experiences, type CompanyId, type Experience } from '#/data/experiences.ts';
import { useActiveSection } from '#/hooks/useActiveSection.ts';
import { useMediaQuery } from '#/hooks/useMediaQuery.ts';

import CompanyLogo from './CompanyLogo.tsx';
import ModelStage from './ModelStage.tsx';

const main = experiences.filter((e) => e.highlights);
const earlier = experiences.filter((e) => !e.highlights);
const mainIds = main.map((e) => e.id);

const Heading = ({ exp }: { exp: Experience }) => (
  <>
    <h3 className="flex items-center gap-[0.45em] type-heading">
      <CompanyLogo company={exp.id} />
      {exp.company}
    </h3>
    <p className="mt-1.5 text-soft">{exp.role}</p>
    <p className="text-soft">
      {exp.period}, {exp.location === 'Remote' ? 'remote' : exp.location}
    </p>
  </>
);

/** Stays beside the list and shows the object of the role being read */
const FollowingStage = ({ on }: { on: boolean }) => {
  const activeId = useActiveSection(mainIds);
  const index = Math.max(
    0,
    main.findIndex((e) => e.id === activeId),
  );
  return (
    <ModelStage
      shots={main[index]!.shots}
      next={main[index + 1]?.shots[0].model}
      on={on}
      sizes="45vw"
      className="sticky top-[max(72px,calc(50dvh-min(44dvh,21vw)))] self-start max-lg:hidden"
    />
  );
};

const Work = () => {
  // Narrow screens get a stage per role instead of the one that follows along. The page has both, as
  // stills, and CSS shows one; only that one may go live, since a model can't be in two scenes.
  // Tailwind's `lg` in rem, so the two agree at any browser font size
  const wide = useMediaQuery('(min-width: 64rem)');
  // The stage that was last asked to play; the others go back to their stills
  const [playing, setPlaying] = useState<CompanyId | null>(null);
  const ownStage = (exp: Experience, className: string, shown = true) => (
    <ModelStage
      shots={exp.shots}
      on={shown && playing === exp.id}
      onStart={() => setPlaying(exp.id)}
      sizes="280px"
      className={className}
    />
  );

  return (
    <Section id="work" title="Experience">
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-16">
        <FollowingStage on={wide} />
        <ol>
          {main.map((exp) => (
            <li
              key={exp.id}
              id={exp.id}
              className="flex flex-col justify-center py-10 not-first:border-t not-first:border-line lg:min-h-[54dvh] lg:border-0! lg:py-14"
            >
              {ownStage(exp, 'mx-auto -mt-6 mb-8 w-full max-w-[280px] lg:hidden', !wide)}
              <Heading exp={exp} />
              {exp.result && (
                <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
                  <span className="type-title tabular-nums">{exp.result.figure}</span>
                  <span className="text-[1.15rem]">{exp.result.of}</span>
                </p>
              )}
              <p className="mt-4 max-w-[46ch] text-[1.25rem] leading-[1.4]">{exp.summary}</p>
              <ul className="mt-4 flex max-w-[58ch] list-disc flex-col gap-2 pl-5 text-soft marker:text-line">
                {exp.highlights?.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
      <ol className="mt-10 grid gap-x-16 border-t border-line pt-10 max-lg:gap-y-12 lg:grid-cols-2">
        {earlier.map((exp) => (
          <li key={exp.id} id={exp.id} className="flex items-center gap-6 max-sm:flex-col">
            {ownStage(exp, 'w-[190px] shrink-0')}
            <div className="min-w-0 max-sm:w-full">
              <Heading exp={exp} />
              <p className="mt-3">{exp.summary}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
};

export default Work;
