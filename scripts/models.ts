// Rebuilds the 3D assets with Blender: stills into public/renders, GLBs into public/models.
//   pnpm models              every model
//   pnpm models car rocket   only these
//   OUT=/tmp/x pnpm models   into another folder, to try something out
// Set BLENDER if the binary isn't in the usual place. Needs a Mac with a Metal GPU as written.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const blender = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender';
if (!existsSync(blender)) throw new Error(`Blender not found at ${blender}; set BLENDER`);

const script = fileURLToPath(new URL('blender/build.py', import.meta.url));
const out = process.env.OUT
  ? `${resolve(process.env.OUT)}/`
  : fileURLToPath(new URL('../public/', import.meta.url));
const models = pathToFileURL(`${out}models/`);
const names = process.argv.slice(2);
const started = Date.now();
const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

const code = await new Promise<number | null>((done, fail) => {
  spawn(
    blender,
    ['-b', '--factory-startup', '--python-exit-code', '1', '-P', script, '--', ...names],
    { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, OUT: out } },
  )
    .on('error', fail)
    .on('exit', done);
});
if (code !== 0) throw new Error(`Blender exited with code ${code}`);

// Quantized attributes roughly halve each file and, unlike Draco or Meshopt, need no WebAssembly
// decoder, which the site's Content-Security-Policy would block
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
await Promise.all(
  readdirSync(models)
    .filter((file) => file.endsWith('.glb') && statSync(new URL(file, models)).mtimeMs >= started)
    .map(async (file) => {
      const path = fileURLToPath(new URL(file, models));
      const before = statSync(path).size;
      const document = await io.read(path);
      await document.transform(
        dedup(),
        weld(),
        // Drops triangles that move the surface by less than 0.02% of the model's size
        simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: 0.0002, lockBorder: true }),
        prune(),
        quantize({ quantizePosition: 14, quantizeNormal: 10 }),
      );
      await io.write(path, document);
      console.log(`${file}: ${kb(before)} -> ${kb(statSync(path).size)}`);
    }),
);
