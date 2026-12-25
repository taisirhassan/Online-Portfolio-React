import { test as base, expect, type Page } from '@playwright/test';

/** Playwright's test, but anything the page logs as a warning or an error fails it. That includes
    prerendered HTML that doesn't match what the app draws, and scripts the CSP blocks */
export const test = base.extend<{ expected: RegExp | null; quiet: undefined }>({
  /** A problem the test sets off on purpose */
  expected: [null, { option: true }],
  quiet: [
    async ({ page, expected }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => {
        // The browser gave up on a crossfade; the new page is shown without one
        if (/Transition was (aborted|skipped)/.test(error.message)) return;
        if (!expected?.test(error.message)) problems.push(String(error));
      });
      page.on('console', (message) => {
        const text = message.text();
        if (!['error', 'warning'].includes(message.type())) return;
        // From three.js and its software renderer; neither is something this site can act on
        if (/THREE\.Clock|GPU stall|WebGL-0x/.test(text)) return;
        if (!expected?.test(text)) problems.push(text);
      });
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** Waits until the app has taken over the prerendered page, which is when clicks start to count */
export const ready = (page: Page) =>
  page.waitForFunction(() => {
    const button = document.querySelector('header button');
    return button && Object.keys(button).some((key) => key.startsWith('__reactProps$'));
  });

export { expect };
