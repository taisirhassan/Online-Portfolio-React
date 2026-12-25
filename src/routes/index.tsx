import { createFileRoute } from '@tanstack/react-router';

import Hero from '#/components/hero/Hero.tsx';
import Projects from '#/components/projects/Projects.tsx';
import SiteFooter from '#/components/SiteFooter.tsx';
import Skills from '#/components/skills/Skills.tsx';
import Work from '#/components/work/Work.tsx';
import { SITE_URL } from '#/constants.ts';

const HomePage = () => (
  <>
    <link rel="canonical" href={`${SITE_URL}/`} />
    <main id="main">
      <Hero />
      <Work />
      <Projects />
      <Skills />
    </main>
    <SiteFooter />
  </>
);

export const Route = createFileRoute('/')({
  component: HomePage,
});
