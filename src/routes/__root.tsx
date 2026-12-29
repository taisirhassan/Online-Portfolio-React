import { createRootRoute, Link, Outlet, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import CrashScreen from '#/components/CrashScreen.tsx';
import SiteHeader from '#/components/SiteHeader.tsx';
import TerminalOverlay from '#/components/TerminalOverlay.tsx';
import { button } from '#/components/ui/button.ts';
import { useGoToSection } from '#/hooks/useGoToSection.ts';
import { ThemeContext, useThemeController } from '#/theme.ts';

const RootLayout = () => {
  const navigate = useNavigate();
  const goToSection = useGoToSection();
  const themeState = useThemeController();
  const [terminalOpen, setTerminalOpen] = useState(false);

  // Cmd/Ctrl+K toggles the terminal from anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        setTerminalOpen((v) => !v);
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <ThemeContext value={themeState}>
      <SiteHeader onOpenTerminal={() => setTerminalOpen(true)} />
      <Outlet />
      <TerminalOverlay
        isOpen={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        onNavigate={(id) => {
          setTerminalOpen(false);
          void (id === 'now' ? navigate({ to: '/now' }) : goToSection(id));
        }}
        onTheme={themeState.setTheme}
      />
    </ThemeContext>
  );
};

const NotFound = () => (
  <main
    id="main"
    className="mx-auto grid min-h-[70dvh] max-w-page place-items-center px-gutter text-center"
  >
    <title>Page not found | Taisir Hassan</title>
    <meta name="robots" content="noindex" />
    <div>
      <h1 className="type-title">There’s nothing at this address.</h1>
      <p className="mt-4 text-soft">The page may have moved, or the link has a typo.</p>
      <Link to="/" className={button({ tone: 'solid', class: 'mt-6' })}>
        Go to the homepage
      </Link>
    </div>
  </main>
);

export const Route = createRootRoute({
  component: RootLayout,
  // Errors inside the layout itself (header, terminal) land here; page errors use the router default
  errorComponent: CrashScreen,
  notFoundComponent: NotFound,
});
