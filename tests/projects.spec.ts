import { expect, ready, test } from './test.ts';

test('llaccel: pointing at the timeline names what was busy', async ({ page }) => {
  // No smooth scrolling, so the bars stay where they're measured
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/llaccel');
  await ready(page);
  const bars = page.locator('svg.animate-play-back').first();
  await bars.scrollIntoViewIfNeeded();
  const box = (await bars.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.95, box.y + 5);
  await expect(page.getByText(/^Cycle 6\d,\d{3}\. .*Overlap: finished/)).toBeVisible();
});

test('PiHive: the cluster re-forms as Pis are unplugged', async ({ page }) => {
  await page.goto('/projects/pihive');
  await ready(page);
  const pi = (n: number) => page.getByRole('button', { name: `Pi ${n} , plugged in` });
  const status = page.locator('main [aria-live]');
  await pi(3).click();
  await expect(status).toHaveText('4 Pis each hold about 1/4 of the model. 3 Pis are on standby.');
  await page.getByRole('button', { name: 'Assign whole layers' }).click();
  await expect(status).toHaveText('7 Pis each hold about 1/7 of the model.');
  await pi(1).click();
  await expect(status).toContainText('Pi 1 is offline');
  await page.getByRole('button', { name: 'Reconnect all Pis' }).click();
  await expect(status).toContainText('Each of the 8 Pis holds 1/8 of the model.');
});

test('Crypto chip: the layers come off from the top as you scroll', async ({ page }) => {
  await page.goto('/projects/crypto');
  await ready(page);
  // Bottom layer last, as they're stacked
  const layers = page.getByRole('img', { name: /patch of the chip/ }).locator('img');
  const shown = () =>
    layers.evaluateAll((all) => all.map((layer) => getComputedStyle(layer).opacity).join(''));
  await expect.poll(shown).toBe('111111');
  await page.getByRole('heading', { name: /^Metal 2/ }).scrollIntoViewIfNeeded();
  await page.getByRole('heading', { name: 'Transistors' }).scrollIntoViewIfNeeded();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 250);
  await expect.poll(shown).toBe('100000');
  await page.keyboard.press('Home');
  await expect.poll(shown).toBe('111111');
});
