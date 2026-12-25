import '@fontsource-variable/host-grotesk';
import './styles/global.css';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { PAGES } from './pages.ts';
import { createAppRouter } from './router.tsx';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element #root not found');

const router = createAppRouter();
const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

// Which page scripts/prerender.ts already put in the HTML; not set by the dev server
const { page } = rootEl.dataset;
if (page) await router.load();

const { pathname } = router.state.location;
if (page === (Object.hasOwn(PAGES, pathname) ? pathname : '/404')) {
  // Makes the router nest its Suspense boundaries the way it does when prerendering
  router.ssr = { manifest: undefined };
  hydrateRoot(rootEl, app);
} else {
  // Wait briefly for the font: swapping it in later rewraps the headline, which would shift the
  // page under anyone who followed a link to a section
  await Promise.race([
    document.fonts.load("1em 'Host Grotesk Variable'").catch(() => []),
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]);
  rootEl.replaceChildren();
  createRoot(rootEl).render(app);
}
