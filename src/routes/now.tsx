import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

import Now from '#/components/Now.tsx';
import PageHead from '#/components/PageHead.tsx';
import { button } from '#/components/ui/button.ts';

const NowPage = () => (
  <main id="main" className="mx-auto max-w-page px-gutter pt-12 pb-24">
    <PageHead path="/now" />
    <Link to="/" className={button({ class: 'mb-10' })}>
      <ArrowLeft size={17} aria-hidden="true" /> Back to home
    </Link>
    <Now />
  </main>
);

export const Route = createFileRoute('/now')({
  component: NowPage,
});
