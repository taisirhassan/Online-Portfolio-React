import { createFileRoute } from '@tanstack/react-router';

import Hero from '#/components/hero/Hero.tsx';
import PageHead from '#/components/PageHead.tsx';
import Projects from '#/components/projects/Projects.tsx';
import SiteFooter from '#/components/SiteFooter.tsx';
import Skills from '#/components/skills/Skills.tsx';
import Work from '#/components/work/Work.tsx';

const HomePage = () => (
  <>
    <PageHead path="/" />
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
