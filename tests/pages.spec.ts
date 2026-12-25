import AxeBuilder from '@axe-core/playwright';

import { SITE_URL } from '../src/constants.ts';
import { PAGES } from '../src/pages.ts';
import { expect, ready, test } from './test.ts';

for (const [path, { title, description, card }] of Object.entries(PAGES)) {
  test.describe(path, () => {
    test('is complete before any script runs', async ({ request }) => {
      const html = await (await request.get(path)).text();
      expect(html).toContain(`<title>${title}</title>`);
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${path}"/>`);
      expect(html).toContain(`<meta name="description" content="${description}">`);
      expect(html).toContain(`<meta property="og:image" content="${SITE_URL}/cards/${card}.png">`);
      expect(html).toContain('<h1');
      expect(await (await request.get(`/cards/${card}.png`)).body()).toHaveProperty('length');
    });

    test('keeps the prerendered page when the app takes over', async ({ page }) => {
      await page.addInitScript(() => {
        new MutationObserver((_, observer) => {
          const header = document.querySelector('header');
          if (!header) return;
          header.dataset.original = 'yes';
          observer.disconnect();
        }).observe(document, { childList: true, subtree: true });
      });
      await page.goto(path);
      // The clock only starts once the app is running
      if (path !== '/now') await ready(page);
      await expect(page.locator('header').first()).toHaveAttribute('data-original', 'yes');
      await expect(page).toHaveTitle(title);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`fits and passes axe on the ${colorScheme} theme`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map((n) => n.html)])).toEqual([]);

        const { width, height } = page.viewportSize()!;
        for (const w of width > 1000 ? [width, 1024, 768] : [width, 320]) {
          await page.setViewportSize({ width: w, height });
          const wider = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(wider, `sideways scroll at ${w}px`).toBe(0);
        }

        // Scroll past everything so lazy pictures load
        for (const image of await page.locator('img:visible').all())
          await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            page.evaluate(() =>
              [...document.images]
                .filter((i) => i.checkVisibility() && !(i.complete && i.naturalWidth))
                .map((i) => i.src),
            ),
          )
          .toEqual([]);
      });
    }
  });
}

test('an unknown address says so', async ({ page }) => {
  await page.goto('/nothing-here');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'There’s nothing at this address.',
  );
  await page.getByRole('link', { name: 'Go to the homepage' }).click();
  await expect(page).toHaveTitle(PAGES['/'].title);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the homepage can still be read and used', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#projects h3').first()).toBeVisible();
    await page
      .locator('#pihive')
      .getByRole('link', { name: /How it works/ })
      .click();
    await expect(page).toHaveTitle(PAGES['/projects/pihive'].title);
  });
});
