import '@fontsource-variable/host-grotesk';
import './styles/global.css';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { createAppRouter } from './router.tsx';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element #root not found');

// The page scripts/prerender.ts put in this HTML. The dev server doesn't have any
const { page } = rootEl.dataset;
// Hosts also serve it at addresses like /now/ and /now.html
if (page && page !== '/404' && page !== window.location.pathname) {
  const { search, hash } = window.location;
  window.history.replaceState(null, '', page + search + hash);
}

const router = createAppRouter();
const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

await router.load();
// Crossfade between pages with the browser's View Transitions API. Not on the first one: it has
// nothing to fade from, and a fade swallows any clicks while it runs
router.options.defaultViewTransition = true;

if (page) {
  // The router is less strict than the host about capitals and slashes. If it knows the page after
  // all, go to its proper address. An address with too much on the end matches too, but fails
  const known = router.state.matches.at(1);
  if (page === '/404' && known?.status === 'success') {
    const { search, hash } = window.location;
    window.location.replace(known.fullPath + search + hash);
  } else {
    // Makes the router nest its Suspense boundaries the way it does when prerendering
    router.ssr = { manifest: undefined };
    hydrateRoot(rootEl, app);
  }
} else {
  // Wait briefly for the font: swapping it in later rewraps the headline, which would shift the
  // page under anyone who followed a link to a section
  await Promise.race([
    document.fonts.load("1em 'Host Grotesk Variable'").catch(() => []),
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]);
  createRoot(rootEl).render(app);
}
