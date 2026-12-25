import '@fontsource-variable/host-grotesk';
import './styles/global.css';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import CrashScreen from './components/CrashScreen.tsx';
import { routeTree } from './routeTree.gen.ts';

const router = createRouter({
  routeTree,
  scrollRestoration: true,
  // New pages open at the top, without the smooth scroll that in-page links get
  scrollRestorationBehavior: 'instant',
  defaultPreload: 'intent',
  defaultErrorComponent: CrashScreen,
  // Crossfade between pages with the browser's View Transitions API
  defaultViewTransition: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element #root not found');

// Wait briefly for the font: swapping it in later rewraps the headline, which would shift the page
// under anyone who followed a link to a section
await Promise.race([
  document.fonts.load("1em 'Host Grotesk Variable'").catch(() => []),
  new Promise((resolve) => setTimeout(resolve, 600)),
]);

createRoot(rootEl).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
