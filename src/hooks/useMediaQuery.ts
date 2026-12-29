import { useSyncExternalStore } from 'react';

/** Whether a CSS media query matches, kept up to date as it changes */
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    // Prerendered pages are the same for everyone, so this only settles once the page is live
    () => false,
  );
