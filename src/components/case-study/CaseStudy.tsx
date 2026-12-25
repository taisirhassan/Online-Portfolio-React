import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, ArrowUpRight, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from 'tailwind-variants';

import PageHead from '#/components/PageHead.tsx';
import SectionLink from '#/components/SectionLink.tsx';
import SiteFooter from '#/components/SiteFooter.tsx';
import { button } from '#/components/ui/button.ts';
import { PROJECTS } from '#/data/projects.ts';
import type { PagePath } from '#/pages.ts';

interface CaseStudyProps {
  /** Address of this page, from src/data/projects.ts */
  path: PagePath;
  /** What it is, in a sentence or two */
  lead: string;
  /** Sits beside the title */
  figure: ReactNode;
  /** Gives the figure more room than the words */
  wide?: boolean;
  children: ReactNode;
}

/** A project's own page */
const CaseStudy = ({ path, lead, figure, wide, children }: CaseStudyProps) => {
  const withPages = PROJECTS.filter((p) => p.page);
  const index = withPages.findIndex((p) => p.page === path);
  const project = withPages[index]!;
  const next = withPages[(index + 1) % withPages.length];

  return (
    <>
      <PageHead path={path} />
      <main id="main" className="mx-auto max-w-page px-gutter pt-8">
        <SectionLink to="projects" className={button()}>
          <ArrowLeft size={17} aria-hidden="true" /> All projects
        </SectionLink>
        <header
          className={cn(
            'mt-10 mb-[clamp(56px,8vw,104px)] items-center gap-x-16 lg:grid',
            wide ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]' : 'lg:grid-cols-2',
          )}
        >
          <div>
            <h1 className="type-hero">{project.title}</h1>
            {project.award && (
              <p className="mt-4 flex items-center gap-2 font-medium">
                <Trophy size={17} aria-hidden="true" /> {project.award}
              </p>
            )}
            <p className="mt-5 max-w-[44ch] text-[1.25rem] leading-[1.45]">{lead}</p>
            <p className="mt-4 text-soft">{project.stack.join(', ')}</p>
            <a
              href={project.repo}
              target="_blank"
              rel="noopener noreferrer"
              className={button({ tone: 'solid', class: 'mt-7' })}
            >
              Source code <ArrowUpRight size={17} aria-hidden="true" />
              <span className="sr-only">, opens in a new tab</span>
            </a>
          </div>
          <div className="max-lg:mt-10">{figure}</div>
        </header>
        {children}
        {next?.page && (
          <Link
            to={next.page}
            className="group flex items-center justify-between gap-6 border-t border-line pt-8"
          >
            <span>
              <span className="block text-soft">Next project</span>
              <span className="type-title">{next.title}</span>
            </span>
            <ArrowRight
              size={32}
              aria-hidden="true"
              className="shrink-0 transition-transform duration-300 group-hover:translate-x-1.5"
            />
          </Link>
        )}
      </main>
      <SiteFooter />
    </>
  );
};

/** One part of the story: its heading on the left, the rest beside it */
export const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="gap-x-16 border-t border-line pt-8 pb-[clamp(56px,8vw,104px)] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]">
    <h2 className="type-heading max-lg:mb-5">{title}</h2>
    <div className="flex flex-col gap-5 [&>p]:max-w-[64ch]">{children}</div>
  </section>
);

export default CaseStudy;
