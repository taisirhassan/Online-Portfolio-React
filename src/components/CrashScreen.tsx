import type { ErrorComponentProps } from '@tanstack/react-router';

import { button } from '#/components/ui/button.ts';

/** Route-level error screen, used as the router's error component */
const CrashScreen = ({ error }: ErrorComponentProps) => (
  <main id="main" role="alert" className="grid min-h-dvh place-items-center px-gutter">
    <div className="max-w-md rounded-3xl bg-raised p-8">
      <h1 className="type-heading">This page crashed while rendering.</h1>
      <p className="mt-2 text-soft">
        Reloading usually fixes it. If it keeps happening, the error was:
      </p>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-paper p-3 font-mono text-sm text-soft">
        {error instanceof Error ? error.message : String(error)}
      </pre>
      <button
        type="button"
        className={button({ tone: 'solid', class: 'mt-5' })}
        onClick={() => window.location.reload()}
      >
        Reload page
      </button>
    </div>
  </main>
);

export default CrashScreen;
