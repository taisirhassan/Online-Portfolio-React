import type { JSHandle, Page } from '@playwright/test';

import {
  drawRow,
  HEIGHT,
  homeView,
  move,
  PALETTES,
  PASSES,
  WIDTH,
  withFormat,
  type View,
} from '../src/mandelbrot/chip.ts';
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

/** Each layer of the crypto chip from the bottom up: on it, lifted off or gone */
const layers = (page: Page) =>
  page
    .getByRole('img', { name: /patch of the chip/ })
    .locator('img')
    .evaluateAll((all) =>
      all.map((layer) => {
        const { opacity, translate } = getComputedStyle(layer);
        return opacity === '0' ? 'gone' : translate === 'none' ? 'on' : 'lifted';
      }),
    );
const steps = ['power', 'metal-3', 'metal-2', 'metal-1', 'local', 'transistors'];
/** What the layers look like at a step */
const apart = (step: string) => {
  const level = steps.length - 1 - steps.indexOf(step);
  return steps.map((_, at) => (at > level ? 'gone' : at === level && at > 0 ? 'lifted' : 'on'));
};

for (const [name, viewport] of Object.entries({
  desktop: { width: 1440, height: 900 },
  'upright phone': { width: 390, height: 844 },
  'small phone': { width: 320, height: 568 },
  'phone on its side': { width: 844, height: 390 },
  'short window': { width: 650, height: 700 },
  'very small phone': { width: 320, height: 480 },
  'tiny window': { width: 320, height: 400 },
  'tiny window on its side': { width: 480, height: 400 },
})) {
  test.describe(`Crypto chip, ${name}`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });

    test('the layers come off from the top as you scroll, and go back on', async ({ page }) => {
      await page.goto('/projects/crypto');
      await ready(page);
      await expect.poll(() => layers(page)).toEqual(steps.map(() => 'on'));
      for (const step of [...steps, ...steps.toReversed()]) {
        await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), `layer-${step}`);
        await expect.poll(() => layers(page)).toEqual(apart(step));
      }
    });

    test('a link to a layer shows it with its text in view', async ({ page }) => {
      await page.goto('/projects/crypto#layer-metal-2');
      await ready(page);
      await expect.poll(() => layers(page)).toEqual(apart('metal-2'));
      const step = page.locator('#layer-metal-2');
      await expect(step).toBeInViewport({ ratio: 1 });
      const text = (await step.boundingBox())!;
      // With the space around it, which covers what's behind too
      const stage = page.getByRole('img', { name: /patch of the chip/ }).locator('..');
      const chip = (await stage.boundingBox())!;
      const beside = text.x + text.width <= chip.x;
      expect(beside || text.y >= chip.y + chip.height).toBe(true);
    });
  });
}

test('Crypto chip: resizing the window keeps up with the text', async ({ page }) => {
  // Layers change at once, so none is caught halfway
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/crypto');
  await ready(page);
  await page.evaluate(() => window.scrollTo({ top: 2000, behavior: 'instant' }));
  await expect.poll(() => layers(page)).toContain('lifted');
  const before = await layers(page);
  await page.setViewportSize({ width: 1440, height: 600 });
  await expect.poll(() => layers(page)).not.toEqual(before);
  await page.waitForTimeout(200);
  // Scrolling works it out afresh, and has nothing to correct
  const after = await layers(page);
  await page.evaluate(() => window.scrollBy({ top: 1, behavior: 'instant' }));
  await page.waitForTimeout(200);
  expect(await layers(page)).toEqual(after);
});

const FRAME = WIDTH * HEIGHT * 3;

/** A picture's red, green and blue, as the browser decodes or draws it */
const pixels = async (source: JSHandle<HTMLImageElement | HTMLCanvasElement>) => {
  const text = await source.evaluate((picture) => {
    const context = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!;
    context.drawImage(picture, 0, 0);
    const { data } = context.getImageData(0, 0, picture.width, picture.height);
    // Text survives the trip to Node far faster than a list of numbers
    return Array.from(data, (v, i) => (i % 4 === 3 ? '' : String.fromCharCode(v))).join('');
  });
  return Buffer.from(text, 'latin1');
};

const drawn = (view: View) => {
  const picture = new Uint8Array(WIDTH * HEIGHT);
  for (const size of PASSES) {
    for (let row = 0; row < HEIGHT; row += size) drawRow(picture, view, size, row);
  }
  return Buffer.from([...picture].flatMap((index) => PALETTES[0]![index]!));
};

test('Mandelbrot chip: the port draws what the chip’s simulation drew', async ({ page }) => {
  await page.goto('/now');
  const frames = await pixels(
    await page.evaluateHandle(async () => {
      const image = new Image();
      image.src = '/media/mandelbrot.webp';
      await image.decode();
      return image;
    }),
  );
  expect(frames.length).toBe(19 * FRAME);
  for (let zoom = 0; zoom < 19; zoom++) {
    const frame = frames.subarray(zoom * FRAME, (zoom + 1) * FRAME);
    expect(drawn({ ...homeView(25), zoom }).equals(frame), `zoom ${zoom}`).toBe(true);
  }
});

test('Mandelbrot chip: the page draws, zooms, moves and changes format', async ({ page }) => {
  await page.goto('/projects/mandelbrot');
  await ready(page);
  const explorer = page.locator('main header');
  const fact = (name: string) =>
    explorer.locator('dl > div').filter({ hasText: name }).locator('dd');
  const press = (name: string) => explorer.getByRole('button', { name, exact: true }).click();
  /** Whether the finished picture is the one worked out here */
  const shows = async (view: View) => {
    const canvas = await page.evaluateHandle(() => document.querySelector('canvas')!);
    const picture = drawn(view);
    await expect
      .poll(async () => (await pixels(canvas)).equals(picture), { timeout: 20_000 })
      .toBe(true);
    await expect(fact('Est. time')).toHaveText(/^\d+\.\d s$/);
  };

  let view = homeView(25);
  await shows(view);
  await expect(fact('Est. time')).toHaveText('1.3 s');

  // The middle of a point that whole pixels would miss
  const [column, row] = [58, 49];
  const box = (await explorer.locator('canvas').boundingBox())!;
  await page.mouse.click(
    box.x + (box.width * (column + 0.5)) / WIDTH,
    box.y + (box.height * (row + 0.5)) / HEIGHT,
  );
  await expect(fact('Scale')).toHaveText('2×');
  await press('Pan right');
  view = move(move(view, column - WIDTH / 2, row - HEIGHT / 2, 1), 16, 0);
  await shows(view);

  // 24 bits can't tell points apart past 16,384×
  await press('32 bits');
  await press('Reset view');
  for (let zoom = 0; zoom < 22; zoom++) await press('Zoom in 2×');
  await expect(fact('Scale')).toHaveText('4,194,304×');
  await expect(fact('Gap (steps)')).toHaveText('1');
  await press('24 bits');
  await expect(fact('Scale')).toHaveText('16,384×');
  await expect(fact('Gap (steps)')).toHaveText('1');
  await shows(withFormat({ ...homeView(29), zoom: 22 }, 21));
});

test('Mandelbrot chip: the longest numbers fit on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/projects/mandelbrot');
  await ready(page);
  await page.getByRole('button', { name: '32 bits' }).click();
  const values = page.locator('main header dd');
  const zoomIn = page.getByRole('button', { name: 'Zoom in 2×', exact: true });
  for (let zoom = 0; zoom <= 22; zoom++) {
    if (zoom) await zoomIn.click();
    const spare = await values.evaluateAll((all) =>
      all.map((value) => value.clientWidth - value.scrollWidth),
    );
    expect(Math.min(...spare), `zoom ${zoom}`).toBeGreaterThanOrEqual(0);
  }
});

test.describe('Mandelbrot chip, without its worker', () => {
  test.use({ expected: /Failed to load resource/ });
  test('says so and keeps the still', async ({ page }) => {
    await page.route('**/worker-*.js', (route) => route.abort());
    await page.goto('/projects/mandelbrot');
    await expect(
      page.getByText('Only a still image is available. Reload the page to try the explorer again.'),
    ).toBeVisible();
    await expect(page.getByRole('img', { name: /Mandelbrot set/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '32 bits' })).toHaveCount(0);
  });
});
