import { createRouter, type RouterHistory } from '@tanstack/react-router';

import CrashScreen from './components/CrashScreen.tsx';
import { routeTree } from './routeTree.gen.ts';

/** `history` is for prerendering, where there's no address bar to read */
export const createAppRouter = (history?: RouterHistory) =>
  createRouter({
    routeTree,
    ...(history && { history }),
    // On the server this adds an inline script, which the Content-Security-Policy blocks
    scrollRestoration: !history,
    // New pages open at the top, without the smooth scroll that in-page links get
    scrollRestorationBehavior: 'instant',
    defaultPreload: 'intent',
    defaultErrorComponent: CrashScreen,
    // Crossfade between pages with the browser's View Transitions API. The first page has nothing to
    // fade from, and a fade would swallow any clicks while it runs
    defaultViewTransition: { types: ({ fromLocation }) => (fromLocation ? [] : false) },
  });

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
