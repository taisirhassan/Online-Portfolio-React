import { test as base, expect, type Page } from '@playwright/test';

/** Playwright's test, but anything the page logs as a warning or an error fails it. That includes
    prerendered HTML that doesn't match what the app draws, and scripts the CSP blocks */
export const test = base.extend<{ quiet: undefined }>({
  quiet: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(String(error)));
      page.on('console', (message) => {
        const text = message.text();
        if (!['error', 'warning'].includes(message.type())) return;
        // From three.js and its software renderer; neither is something this site can act on
        if (/THREE\.Clock|GPU stall|WebGL-0x/.test(text)) return;
        problems.push(text);
      });
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** Waits until the app has taken over the prerendered page. The clock only starts then */
export const ready = (page: Page) => expect(page.locator('footer time')).toBeVisible();

export { expect };
