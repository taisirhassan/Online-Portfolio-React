import { Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight, Trophy } from 'lucide-react';
import { useState } from 'react';
import { cn } from 'tailwind-variants';

import Section from '#/components/Section.tsx';
import { button, textLink } from '#/components/ui/button.ts';
import { PROJECTS, type Media, type Project, type Track } from '#/data/projects.ts';

import ChipZoom from './ChipZoom.tsx';
import Clip from './Clip.tsx';
import EngineTimeline from './EngineTimeline.tsx';

type Filter = 'all' | Track;

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'software', label: 'Software' },
];

const Award = ({ children }: { children: string }) => (
  <p className="mt-2 flex items-center gap-2 font-medium">
    <Trophy size={17} aria-hidden="true" /> {children}
  </p>
);

const Source = ({ project }: { project: Project }) =>
  project.repo && (
    <a
      href={project.repo}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('inline-flex w-fit items-center gap-1 font-medium', textLink)}
    >
      Source
      <span className="sr-only"> for {project.title}, opens in a new tab</span>
      <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );

const ReadMore = ({ project }: { project: Project }) =>
  project.page && (
    <Link to={project.page} className={button({ tone: 'solid' })}>
      How it works
      <span className="sr-only">: {project.title}</span>
      <ArrowRight size={17} aria-hidden="true" />
    </Link>
  );

const picture = (name: string, alt: string, className?: string) => (
  <img
    src={`/projects/${name}.webp`}
    alt={alt}
    loading="lazy"
    decoding="async"
    className={cn('size-full object-cover', className)}
  />
);

const Picture = ({ media }: { media: Exclude<Media, { kind: 'engines' }> }) => (
  <div className="aspect-4/3 overflow-clip rounded-2xl bg-raised">
    {media.kind === 'zoom' ? (
      <ChipZoom />
    ) : media.kind === 'video' ? (
      <Clip name={media.name} alt={media.alt} />
    ) : media.dark ? (
      // The browser skips the one that's hidden
      <>
        {picture(media.src, media.alt, '[[data-theme=dark]_&]:hidden')}
        {picture(media.dark, media.alt, 'not-[[data-theme=dark]_&]:hidden')}
      </>
    ) : (
      picture(media.src, media.alt)
    )}
  </div>
);

const Projects = () => {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = PROJECTS.filter((p) => filter === 'all' || p.tracks.includes(filter));
  const featured = shown.filter((p) => p.media);
  // The first project gets a full-width row; so does the last one if it would sit alone in its row
  const isWide = (i: number) => i === 0 || (i === featured.length - 1 && i % 2 === 1);
  const rest = shown.filter((p) => !p.media);

  return (
    <Section
      id="projects"
      title="Selected projects"
      aside={
        <div role="group" aria-label="Filter projects" className="flex rounded-full bg-raised p-1">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                'min-h-10 rounded-full px-4 font-medium transition-colors',
                filter === f.id ? 'bg-ink text-paper' : 'text-soft hover:text-ink',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      }
    >
      <ul className="grid gap-x-16 gap-y-14 md:grid-cols-2">
        {featured.map((p, i) => (
          <li
            key={p.id}
            id={p.id}
            className={cn(
              isWide(i) && 'items-center gap-x-16 md:col-span-2 md:grid md:grid-cols-2',
            )}
          >
            {p.media?.kind === 'engines' ? (
              <EngineTimeline />
            ) : (
              p.media && <Picture media={p.media} />
            )}
            <div className={cn('mt-6', isWide(i) && 'md:mt-0')}>
              <h3 className={isWide(i) ? 'type-title' : 'type-heading'}>{p.title}</h3>
              {p.award && <Award>{p.award}</Award>}
              <p className={cn('mt-3 max-w-[52ch]', isWide(i) && 'text-[1.25rem] leading-[1.45]')}>
                {p.blurb}
              </p>
              <p className="mt-3 text-soft">{p.stack.join(', ')}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ReadMore project={p} />
                <Source project={p} />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <ul className="mt-20">
        {rest.map((p) => (
          <li
            key={p.id}
            className="grid gap-x-8 gap-y-1 border-t border-line py-6 md:grid-cols-[1.1fr_1.6fr_5.5rem]"
          >
            <div>
              <h3 className="text-[1.2rem] font-medium tracking-[-0.01em]">{p.title}</h3>
              {p.award && <Award>{p.award}</Award>}
            </div>
            <div>
              <p>{p.blurb}</p>
              <p className="mt-1 text-soft">{p.stack.join(', ')}</p>
            </div>
            <div className="max-md:mt-2 md:text-right">
              <Source project={p} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
};

export default Projects;
