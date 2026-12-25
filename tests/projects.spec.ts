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
