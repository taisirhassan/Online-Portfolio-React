import { PAGES } from '../src/pages.ts';
import { expect, ready, test } from './test.ts';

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

  // One viewer serves the whole row, and a plain click still follows the link
  const rocket = lineup.getByRole('link', { name: 'Waterloo Rocketry' });
  await rocket.hover();
  await expect(rocket).toHaveCSS('cursor', 'grab', { timeout: 25_000 });
  await expect(canvas).toHaveCount(1);
  await expect(vault.locator('img')).not.toHaveCSS('opacity', '0');
  await rocket.click();
  await expect(page).toHaveURL('/#rocketry');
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
