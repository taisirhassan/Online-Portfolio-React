import { createContext, use, useEffect, useState } from 'react';

import { useMediaQuery } from '#/hooks/useMediaQuery.ts';

type Theme = 'dark' | 'light';

export interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeState | null>(null);

export const useTheme = (): ThemeState => {
  const state = use(ThemeContext);
  if (!state) throw new Error('useTheme must be used inside <ThemeContext>');
  return state;
};

const STORAGE_KEY = 'theme';

/** Page background per theme, mirrored into <meta name="theme-color"> for the browser chrome */
const THEME_COLOR: Record<Theme, string> = { dark: '#26292e', light: '#e6e8eb' };

// try/catch helpers live outside components so React Compiler can optimize them
const readChoice = (): Theme | null => {
  // Prerendering
  if (typeof document === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'dark' || stored === 'light' ? stored : null;
  } catch {
    return null;
  }
};

const saveChoice = (theme: Theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is reloaded
  }
};

/**
 * Owns the theme for the whole app: the visitor's saved choice, or the system's until they make
 * one. Keeps <html data-theme> and theme-color in sync. Provide its result via ThemeContext
 */
export const useThemeController = (): ThemeState => {
  const [choice, setChoice] = useState(readChoice);
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const theme = choice ?? (systemDark ? 'dark' : 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    // Browser chrome (mobile address bar, PWA title bar) follows the page background
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  }, [theme]);

  const setTheme = (next: Theme) => {
    setChoice(next);
    saveChoice(next);
  };

  return { theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') };
};
