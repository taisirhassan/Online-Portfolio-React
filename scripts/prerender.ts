// Second half of `pnpm build`: writes every page's HTML into build/, so it shows before any
// JavaScript runs and links to it get their own preview. The script then takes over the same markup.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'vite-plus';

import { RESUMES, SITE_URL } from '../src/constants.ts';
import { PAGES, type PagePath } from '../src/pages.ts';

const root = new URL('../', import.meta.url);
const out = new URL('build/', root);
const temp = new URL('node_modules/.tmp/prerender/', root);

await build({
  root: fileURLToPath(root),
  logLevel: 'warn',
  build: {
    ssr: 'src/prerender.tsx',
    outDir: fileURLToPath(temp),
    emptyOutDir: true,
    copyPublicDir: false,
  },
});
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- it's src/prerender.tsx, just bundled
const { renderPage } = (await import(new URL('prerender.js', temp).href)) as {
  renderPage: (path: string) => Promise<string>;
};

const template = await readFile(new URL('index.html', out), 'utf8');
const font = (await readdir(new URL('assets/', out))).find((file) =>
  /^host-grotesk-latin-wght-normal.*\.woff2$/.test(file),
);
if (!font) throw new Error('The font to preload is missing from build/assets');

interface Chunk {
  file: string;
  imports?: string[];
}
const manifestFile = new URL('.vite/manifest.json', out);
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Vite wrote it a moment ago
const manifest = JSON.parse(await readFile(manifestFile, 'utf8')) as Record<string, Chunk>;
await rm(new URL('.vite/', out), { recursive: true });

/** The scripts a page needs on top of the main one, found through its route file */
const scriptsFor = (path: string) => {
  const route = path === '/' ? 'index' : path.slice(1).replaceAll('/', '.');
  const entry = `src/routes/${route}.tsx?tsr-split=component`;
  if (!manifest[entry]) throw new Error(`No script found for ${path}`);
  const found = new Set<string>();
  const visit = (key: string) => {
    const chunk = manifest[key];
    if (!chunk || key === 'index.html' || found.has(chunk.file)) return;
    found.add(chunk.file);
    chunk.imports?.forEach(visit);
  };
  visit(entry);
  // The rest are the main script's own, which Vite has already listed
  return [...found].filter((file) => !template.includes(file));
};

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const meta = (key: 'name' | 'property', name: string, content: string) =>
  `<meta ${key}="${name}" content="${escape(content)}">`;

const describe = (path: string, page: (typeof PAGES)[PagePath]) => {
  const image = `${SITE_URL}/cards/${page.card}.png`;
  return [
    meta('name', 'description', page.description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:url', `${SITE_URL}${path}`),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', page.cardAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    ...scriptsFor(path).map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`),
  ];
};

const write = async (path: string, file: string, head: string[]) => {
  const html = await renderPage(path);
  // The Content-Security-Policy would block it, and the page would then stay half finished
  if (html.includes('<script')) throw new Error(`${path} was rendered with an inline script`);
  // React puts what belongs in <head> first
  const [hoisted = ''] = /^(?:<(?:link|meta)\b[^>]*>|<title>[^<]*<\/title>)*/.exec(html) ?? [];
  const preload = `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${font}">`;
  const page = template
    .replace(/<title>.*?<\/title>/, () => [preload, hoisted, ...head].join('\n    '))
    .replace(
      '<div id="root"></div>',
      () => `<div id="root" data-page="${path}">${html.slice(hoisted.length)}</div>`,
    );
  const target = new URL(file, out);
  await mkdir(dirname(fileURLToPath(target)), { recursive: true });
  await writeFile(target, page);
};

const pages = Object.entries(PAGES);
await Promise.all([
  ...pages.map(([path, page]) =>
    write(path, path === '/' ? 'index.html' : `${path.slice(1)}.html`, describe(path, page)),
  ),
  // Netlify answers with this one, and a 404 status, when nothing else matches
  write('/404', '404.html', [meta('name', 'robots', 'noindex')]),
  writeFile(
    new URL('sitemap.xml', out),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...Object.keys(PAGES), ...Object.values(RESUMES).map((resume) => resume.file)]
  .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
  .join('\n')}
</urlset>
`,
  ),
]);
// Not sooner: each page's code is imported when it's rendered
await rm(temp, { recursive: true });
console.log(`Prerendered ${pages.length} pages and 404.html`);
