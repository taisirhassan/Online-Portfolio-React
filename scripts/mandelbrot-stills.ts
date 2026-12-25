// Draws the Mandelbrot page's still pictures into public/media/ with the chip's own arithmetic:
// what each of its four passes leaves on the screen. Runs as part of `pnpm assets`
import { writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';

import { drawRow, HEIGHT, homeView, PALETTES, PASSES, WIDTH } from '../src/mandelbrot/chip.ts';

const chunk = (type: string, data: Uint8Array) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/** A PNG with one byte per point and the chip's colours as its palette */
const png = (picture: Uint8Array) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(HEIGHT, 4);
  // 8 bits per point, indexed colour
  header.set([8, 3], 8);
  const rows = Buffer.alloc((WIDTH + 1) * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    rows.set(picture.subarray(y * WIDTH, (y + 1) * WIDTH), y * (WIDTH + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(PALETTES[0]!.flat())),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const picture = new Uint8Array(WIDTH * HEIGHT);
const files = PASSES.map((size) => {
  for (let row = 0; row < HEIGHT; row += size) drawRow(picture, homeView(25), size, row);
  return { name: `mandelbrot-pass-${size}.png`, data: png(picture) };
});
await Promise.all(
  files.map(({ name, data }) =>
    writeFile(new URL(`../public/media/${name}`, import.meta.url), data),
  ),
);
console.log(`Wrote ${files.map((file) => file.name).join(', ')}`);
