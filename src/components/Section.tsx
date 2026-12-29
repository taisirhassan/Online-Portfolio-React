import type { ReactNode } from 'react';

interface SectionProps {
  id: string;
  title: string;
  /** Sits on the title's line, at the far end */
  aside?: ReactNode;
  children: ReactNode;
}

const Section = ({ id, title, aside, children }: SectionProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className="mx-auto max-w-page px-gutter pt-[clamp(88px,12vw,168px)]"
  >
    <header className="mb-[clamp(28px,4vw,56px)] flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <h2 id={`${id}-title`} className="type-title">
        {title}
      </h2>
      {aside}
    </header>
    {children}
  </section>
);

export default Section;
