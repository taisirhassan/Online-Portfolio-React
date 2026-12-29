import type { Page } from '@playwright/test';

import { PAGES } from '../src/pages.ts';
import { expect, ready, test } from './test.ts';

/** Touches the page the way a finger would, next to whatever the mouse is doing */
const finger = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  return (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    touchPoints: { x: number; y: number }[] = [],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
};

test('the model beside the roles follows along', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const stage = page.locator('#work .sticky');
  for (const [id, name] of [
    ['tesla', /robotaxi|Cybercab/i],
    ['bitgo', /vault/i],
  ] as const) {
    await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(stage.getByRole('img').first()).toHaveAccessibleName(name);
    await expect(stage.locator('canvas')).toHaveCount(1);
    // Slow where WebGL runs in software
    await expect(stage.getByRole('button', { name: 'Turn the model left' })).toBeVisible({
      timeout: 25_000,
    });
  }
});

test('objects in the line-up come to life under the pointer, and can be dragged', async ({
  page,
}) => {
  // Then nothing moves unless it's dragged
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  const lineup = page.getByRole('list', { name: 'What I’ve worked on' });
  const canvas = page.locator('#top canvas');
  await expect(canvas).toHaveCount(0);

  const vault = lineup.getByRole('link', { name: 'BitGo' });
  await vault.hover();
  // The cursor changes once the model has taken over from its still. Slow without a GPU
  await expect(vault).toHaveCSS('cursor', 'grab', { timeout: 25_000 });
  await expect(vault.locator('img')).toHaveCSS('opacity', '0');

  // Letting go after a drag stays here
  const { x, y, width, height } = (await vault.boundingBox())!;
  const before = await canvas.screenshot();
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 120, y + height / 2, { steps: 8 });
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
  await page.mouse.up();
  await expect(page).toHaveURL('/');

  // Nor does one straight up, let go of outside. Then Enter still works
  await vault.hover();
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y - 200, { steps: 8 });
  await page.mouse.up();
  await expect(page).toHaveURL('/');

  // One viewer serves the whole row, and a plain click still follows the link
  const rocket = lineup.getByRole('link', { name: 'Waterloo Rocketry' });
  await rocket.hover();
  await expect(rocket).toHaveCSS('cursor', 'grab', { timeout: 25_000 });
  await expect(canvas).toHaveCount(1);
  await expect(vault.locator('img')).not.toHaveCSS('opacity', '0');
  await rocket.click();
  await expect(page).toHaveURL('/#rocketry');
});

const lineupLink = (page: Page, name: string) =>
  page.getByRole('list', { name: 'What I’ve worked on' }).getByRole('link', { name });

/** Brings the vault to life with the mouse, and returns the middle of it */
const wake = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  const vault = lineupLink(page, 'BitGo');
  await vault.hover();
  await expect(vault).toHaveCSS('cursor', 'grab', { timeout: 25_000 });
  const { x, y, width, height } = (await vault.boundingBox())!;
  return { x: x + width / 2, y: y + height / 2 };
};

test('a finger that slips on a live object still follows its link', async ({ page }) => {
  const at = await wake(page);
  const touch = await finger(page);
  await touch('touchStart', [at]);
  await touch('touchMove', [{ x: at.x + 7, y: at.y }]);
  await touch('touchEnd');
  await expect(page).toHaveURL('/#bitgo');
});

for (const name of ['BitGo', 'Microsoft'])
  test(`a stray touch on ${name} does not make a drag follow its link`, async ({ page }) => {
    const at = await wake(page);
    const { x, y, width, height } = (await lineupLink(page, name).boundingBox())!;
    const touch = await finger(page);
    await page.mouse.down();
    await page.mouse.move(at.x + 40, at.y, { steps: 4 });
    await touch('touchStart', [{ x: x + width / 2, y: y + height / 2 }]);
    await touch('touchCancel');
    await page.mouse.move(at.x, at.y, { steps: 4 });
    await page.mouse.up();
    // Time for a click to have gone somewhere
    await page.waitForTimeout(300);
    await expect(page).toHaveURL('/');
  });

test('a tap during a drag still follows its link', async ({ page }) => {
  const at = await wake(page);
  const touch = await finger(page);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y, { steps: 4 });
  await touch('touchStart', [at]);
  await touch('touchEnd');
  await expect(page).toHaveURL('/#bitgo');
  await page.mouse.up();
});

test('a tap that outlasts a drag still follows its link', async ({ page }) => {
  const at = await wake(page);
  const { x, y, width, height } = (await lineupLink(page, 'Microsoft').boundingBox())!;
  const touch = await finger(page);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y, { steps: 4 });
  await touch('touchStart', [{ x: x + width / 2, y: y + height / 2 }]);
  await page.mouse.move(at.x, at.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL('/');
  await touch('touchEnd');
  await expect(page).toHaveURL('/#microsoft');
});

test('a drag does not follow its link with another mouse button down', async ({ page }) => {
  const at = await wake(page);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y, { steps: 4 });
  await page.mouse.down({ button: 'middle' });
  await page.mouse.move(at.x, at.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL('/');
  await page.mouse.up({ button: 'middle' });
});

test('a click after a drag follows its link where the browser captures pointers itself', async ({
  page,
}) => {
  const at = await wake(page);
  // What browsers may do for a pen
  await page.evaluate(() =>
    document.addEventListener(
      'pointerdown',
      ({ target, pointerId }) => {
        if (target instanceof Element) target.closest('a')?.setPointerCapture(pointerId);
      },
      true,
    ),
  );
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y, { steps: 4 });
  await page.mouse.move(at.x, at.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL('/');
  await page.mouse.down();
  await page.mouse.up();
  await expect(page).toHaveURL('/#bitgo');
});

test('a stray touch does not interrupt turning a model with the mouse', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#microsoft');
  await ready(page);
  const stage = page.locator('#work .sticky');
  await expect(stage.getByRole('button', { name: 'Turn the model left' })).toBeVisible({
    timeout: 25_000,
  });
  const canvas = stage.locator('canvas');
  const { x, y, width, height } = (await canvas.boundingBox())!;
  const at = { x: x + width / 2, y: y + height / 2 };
  const touch = await finger(page);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y, { steps: 4 });
  await touch('touchStart', [at]);
  await touch('touchCancel');
  await page.waitForTimeout(300);
  const before = await canvas.screenshot();
  await page.mouse.move(at.x + 160, at.y, { steps: 4 });
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
  await page.mouse.up();
});

test('a live object gives way to its still when the window gets too narrow', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const vault = page.getByRole('list', { name: 'What I’ve worked on' }).getByRole('link', {
    name: 'BitGo',
  });
  await vault.focus();
  await expect(vault).toHaveCSS('cursor', 'grab', { timeout: 25_000 });
  await page.setViewportSize({ width: 500, height: 900 });
  await expect(page.locator('#top canvas')).toHaveCount(0);
  await expect(vault.locator('img')).toHaveCSS('opacity', '1');
});

test.describe('without a graphics card', () => {
  test.use({ expected: /context lost|WEBGL_lose_context/i });
  test('losing it while a model loads leaves the still', async ({ page }) => {
    const held = Promise.withResolvers<void>();
    await page.route('**/models/vault.glb', async (route) => {
      await held.promise;
      await route.continue();
    });
    await page.goto('/');
    await ready(page);
    const vault = page.getByRole('list', { name: 'What I’ve worked on' }).getByRole('link', {
      name: 'BitGo',
    });
    await vault.hover();
    const canvas = page.locator('#top canvas');
    await expect(canvas).toHaveCount(1, { timeout: 25_000 });
    await canvas.evaluate((el: HTMLCanvasElement) =>
      el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
    );
    await expect(canvas).toHaveCount(0);
    const loaded = page.waitForResponse('**/models/vault.glb');
    held.resolve();
    await loaded;
    await expect(vault.locator('img')).toHaveCSS('opacity', '1');
  });
});

test('models survive the window being resized', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const following = page.locator('#work .sticky canvas');
  const own = page.locator('#microsoft canvas');
  await page.locator('#microsoft h3').scrollIntoViewIfNeeded();
  await expect(following).toHaveCount(1);
  // The two layouts share one copy of the model, so they must never both be live
  await page.setViewportSize({ width: 760, height: 900 });
  await expect(following).toHaveCount(0);
  await page.locator('#microsoft').getByRole('button').click();
  await expect(own).toHaveCount(1);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(own).toHaveCount(0);
  await expect(following).toHaveCount(1);
});

test('nothing animates by itself with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#microsoft');
  await ready(page);
  const stage = page.locator('#work .sticky');
  await expect(stage.getByRole('button', { name: 'Turn the model left' })).toBeVisible({
    timeout: 25_000,
  });
  const before = await stage.locator('canvas').screenshot();
  await page.waitForTimeout(1500);
  expect((await stage.locator('canvas').screenshot()).equals(before)).toBe(true);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('models wait for a tap, one at a time', async ({ page }) => {
    await page.goto('/');
    await ready(page);
    const canvases = page.locator('#work canvas');
    await page.locator('#bitgo').scrollIntoViewIfNeeded();
    await expect(canvases).toHaveCount(0);
    await page.locator('#bitgo').getByRole('button', { name: 'Open the vault' }).tap();
    await expect(page.locator('#bitgo canvas')).toBeVisible();
    await expect(page.locator('#bitgo').getByRole('button')).toHaveText('Close the vault');
    await page.locator('#telesat').getByRole('button').tap();
    await expect(page.locator('#telesat canvas')).toBeVisible();
    await expect(canvases).toHaveCount(1);
  });
});

test.describe('with a finger', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('a tap that slips a little still follows the link', async ({ page }) => {
    await page.goto('/');
    await ready(page);
    const vault = page.getByRole('list', { name: 'What I’ve worked on' }).getByRole('link', {
      name: 'BitGo',
    });
    await vault.scrollIntoViewIfNeeded();
    const { x, y, width, height } = (await vault.boundingBox())!;
    const at = { x: x + width / 2, y: y + height / 2 };
    const touch = await finger(page);
    await touch('touchStart', [at]);
    await touch('touchMove', [{ x: at.x + 7, y: at.y }]);
    await touch('touchEnd');
    await expect(page).toHaveURL('/#bitgo');
  });
});

test('projects can be filtered', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const titles = page.locator('#projects h3');
  const all = await titles.count();
  await page.getByRole('button', { name: 'Software', exact: true }).click();
  await expect(titles).not.toHaveCount(all);
  await expect(titles.filter({ hasText: 'RISC-V' })).toHaveCount(0);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(titles).toHaveCount(all);
});

test('project pages open at the top and lead back to the list', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page
    .locator('#pihive')
    .getByRole('link', { name: /How it works/ })
    .click();
  await expect(page).toHaveTitle(PAGES['/projects/pihive'].title);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole('link', { name: 'All projects' }).click();
  await expect(page).toHaveTitle(PAGES['/'].title);
  await expect(page.locator('#projects')).toBeInViewport();
  await expect(page.locator('head link[rel=canonical]')).toHaveCount(1);
});

test('a link to a section goes there', async ({ page }) => {
  await page.goto('/#skills');
  await ready(page);
  await expect(page.locator('#skills h2')).toBeInViewport();
});

test('the theme button wins over the system, and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await ready(page);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('the terminal opens from the keyboard and takes commands', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.keyboard.press('ControlOrMeta+k');
  const terminal = page.getByRole('dialog', { name: 'Terminal' });
  const input = terminal.getByRole('textbox');
  await expect(input).toBeFocused();
  await input.fill('nope');
  await input.press('Enter');
  await expect(terminal.getByRole('log')).toContainText('command not found: nope');
  await input.fill('now');
  await input.press('Enter');
  await expect(terminal).toBeHidden();
  await expect(page).toHaveTitle(PAGES['/now'].title);
});
