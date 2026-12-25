import { AxeBuilder } from '@axe-core/playwright';

import { SITE_URL } from '../src/constants.ts';
import { PAGES } from '../src/pages.ts';
import { expect, ready, test } from './test.ts';

for (const [path, { title, description, card }] of Object.entries(PAGES)) {
  test.describe(path, () => {
    test('is complete before any script runs', async ({ request }) => {
      const html = await (await request.get(path)).text();
      expect(html).toContain(`<title>${title}</title>`);
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${path}"/>`);
      expect(html).toContain(`<meta name="description" content="${description}"/>`);
      expect(html).toContain(`<meta property="og:image" content="${SITE_URL}/cards/${card}.png"/>`);
      expect(html).toContain('<h1');
      const preview = await request.get(`/cards/${card}.png`);
      expect(preview.headers()['content-type']).toBe('image/png');
    });

    test('keeps the prerendered page when the app takes over', async ({ page }) => {
      await page.addInitScript(() => {
        // A crossfade would swallow clicks while it runs
        const start = document.startViewTransition.bind(document);
        document.startViewTransition = (update) => {
          document.documentElement.dataset.faded = 'yes';
          return start(update);
        };
        new MutationObserver((_, observer) => {
          const header = document.querySelector('header');
          if (!header) return;
          header.dataset.original = 'yes';
          observer.disconnect();
        }).observe(document, { childList: true, subtree: true });
      });
      await page.goto(path);
      await ready(page);
      await expect(page.locator('header').first()).toHaveAttribute('data-original', 'yes');
      await expect(page).toHaveTitle(title);
      await expect(page.locator('html')).not.toHaveAttribute('data-faded');

      // Going to another page does fade
      const away =
        path === '/'
          ? page.locator('footer').getByRole('link', { name: 'Now' })
          : page.locator('header').getByRole('link', { name: 'Taisir Hassan' });
      await away.click();
      await expect(page.locator('html')).toHaveAttribute('data-faded', 'yes');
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
          // The body leaves out the room kept for a scrollbar, which clientWidth counts on short pages
          const wider = await page.evaluate(
            () => document.documentElement.scrollWidth - document.body.offsetWidth,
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

test.describe('an unknown address', () => {
  test.use({ expected: /status of 404/ });
  test('gets the not-found page, with a real 404', async ({ page }) => {
    // The first is a folder of pages
    for (const address of ['/projects', '/now/wrong', '/projects/pihive/extra', '/projects/no']) {
      const response = await page.goto(address);
      expect(response?.status()).toBe(404);
      await ready(page);
      await expect(page).toHaveURL(address);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'There’s nothing at this address.',
      );
    }
    await page.getByRole('link', { name: 'Go to the homepage' }).click();
    await expect(page).toHaveTitle(PAGES['/'].title);
    // Nothing of the old page is left behind for search engines
    await expect(page.locator('head meta[name=robots]')).toHaveCount(0);
  });
});

for (const address of ['/projects/pihive/', '/projects/pihive.html', '/Projects/PiHive']) {
  test.describe(address, () => {
    // The host doesn't know the last one; the app does, and sends it on
    test.use({ expected: /status of 404/ });
    test('settles on the page’s own address', async ({ page }) => {
      await page.goto(`${address}?ref=resume#contact`);
      await expect(page).toHaveURL('/projects/pihive?ref=resume#contact');
      await ready(page);
      await expect(page).toHaveTitle(PAGES['/projects/pihive'].title);
      await page.locator('footer').getByRole('link', { name: 'Now' }).click();
      await expect(page).toHaveTitle(PAGES['/now'].title);
      for (const tag of [
        'title',
        'link[rel=canonical]',
        'meta[name=description]',
        'meta[property="og:url"]',
      ])
        await expect(page.locator(`head ${tag}`)).toHaveCount(1);
      await expect(page.locator('head meta[name=robots]')).toHaveCount(0);
    });
  });
}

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
