// Fails if an inline <script> in index.html isn't allowed by the CSP hash in netlify.toml.
// Vite copies inline scripts through unchanged, so hashing the source file matches production.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const read = (file: string) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const [html, netlify] = await Promise.all([read('index.html'), read('netlify.toml')]);

// Only executable inline scripts: <script> with no attributes (JSON-LD blocks aren't subject to CSP)
const missing = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, body = '']) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`)
  .filter((hash) => !netlify.includes(hash));

if (missing.length > 0) {
  console.error(`Inline script hash missing from the CSP in netlify.toml: ${missing.join(' ')}`);
  process.exit(1);
}
console.log('CSP covers every inline script in index.html');
