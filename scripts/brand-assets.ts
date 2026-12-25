// Generates the favicon, app icons and the link-preview (Open Graph) card into public/.
// Run with `pnpm assets` after changing the monogram, colours or card copy (Node runs this .ts directly).
import { readFile, writeFile } from 'node:fs/promises';

import { createElement as h, type ReactNode } from 'react';
import { render } from 'takumi-js';

import { PROJECTS } from '../src/data/projects.ts';
import { PAGES, type PagePath } from '../src/pages.ts';

const out = (file: string) => new URL(`../public/${file}`, import.meta.url);

// Same tokens as the light theme in src/styles/global.css
const PAPER = '#e6e8eb';
const INK = '#16181b';
const SOFT = '#50555d';

// "TH" built from rectangles on a 512 grid (T and H are all straight strokes, so no font needed)
const letters = `
  <rect x="96" y="168" width="150" height="40" />
  <rect x="151" y="168" width="40" height="176" />
  <rect x="276" y="168" width="40" height="176" />
  <rect x="376" y="168" width="40" height="176" />
  <rect x="316" y="236" width="60" height="40" />`;

/** Rounded tile; `bleed` fills the square for maskable and iOS icons */
const monogram = ({
  bleed = false,
} = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${bleed ? 0 : 116}" fill="${INK}" />
  <g fill="${PAPER}">${letters}
  </g>
</svg>
`;

const svgData = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const hostGrotesk = await readFile(
  new URL(
    import.meta
      .resolve('@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2'),
  ),
);
const fonts = [{ name: 'Host Grotesk', data: hostGrotesk }];

interface ProjectCard {
  page: PagePath;
  /** In public/ */
  files: string[];
  size: number;
  right: number;
  top: number;
  round?: number;
}

const projectCards: ProjectCard[] = [
  { page: '/projects/llaccel', files: ['renders/chip.webp'], size: 760, right: -30, top: -70 },
  {
    page: '/projects/pihive',
    files: ['media/pihive-full-light.webp'],
    size: 900,
    right: -290,
    top: 68,
    round: 20,
  },
  {
    page: '/projects/mandelbrot',
    files: ['media/mandelbrot-pass-1.png'],
    size: 840,
    right: -260,
    top: 0,
  },
  {
    page: '/projects/crypto',
    files: [0, 1, 2, 3, 4, 5].map((level) => `media/crypto-layer-${level}.webp`),
    size: 860,
    right: -190,
    top: 40,
  },
];

/** An SVG drawn edge to edge on a square canvas, rasterized to PNG */
const png = (svg: string, size: number) =>
  render(
    h('img', {
      src: svgData(svg),
      width: size,
      height: size,
      style: { width: '100%', height: '100%' },
    }),
    { width: size, height: size },
  );

// Link-preview card: the name over the same line-up as the hero. Each still is 960px square with the
// object standing on a shared ground line; `left` and `size` pack them side by side
const lineup = [
  { model: 'cybercab', left: -14, size: 300 },
  { model: 'satellite', left: 214, size: 300 },
  { model: 'rocket', left: 400, size: 300 },
  { model: 'vault', left: 548, size: 300 },
  { model: 'shield', left: 718, size: 300 },
  { model: 'chip', left: 908, size: 300 },
];
const stills = await Promise.all(
  lineup.map(async ({ model, left, size }) => {
    const file = await readFile(out(`renders/${model}.webp`));
    return h('img', {
      key: model,
      src: `data:image/webp;base64,${file.toString('base64')}`,
      width: size,
      height: size,
      style: { position: 'absolute', left, bottom: 8 },
    });
  }),
);

const card = (children: ReactNode[]) =>
  render(
    h(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          padding: '68px 72px',
          backgroundColor: PAPER,
          color: INK,
          fontFamily: 'Host Grotesk',
        },
      },
      ...children,
    ),
    { width: 1200, height: 630, fonts },
  );

const homeCard = [
  h(
    'div',
    { style: { fontSize: 112, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.04 } },
    'Taisir Hassan',
  ),
  h(
    'div',
    { style: { marginTop: 20, fontSize: 34, lineHeight: 1.35, color: SOFT } },
    'Computer engineering at the University of Waterloo',
  ),
  ...stills,
];

/** A project's card: its name on the left, and on the right its picture, `size` pixels wide. Several
    pictures lie on top of each other */
const projectCard = async ({ page, files, size, right, top, round = 0 }: ProjectCard) => {
  const project = PROJECTS.find((p) => p.page === page);
  if (!project) throw new Error(`No project has the page ${page}`);
  const pictures = await Promise.all(
    files.map(async (file) => {
      const data = await readFile(out(file));
      return h('img', {
        key: file,
        src: `data:image/${file.split('.').at(-1)};base64,${data.toString('base64')}`,
        width: size,
        style: { position: 'absolute', right, top, borderRadius: round },
      });
    }),
  );
  return card([
    ...pictures,
    h(
      'div',
      {
        key: 'title',
        style: {
          width: 480,
          fontSize: project.title.length > 12 ? 68 : 84,
          fontWeight: 500,
          letterSpacing: '-0.035em',
          lineHeight: 1.04,
        },
      },
      project.title,
    ),
    h(
      'div',
      { key: 'by', style: { marginTop: 'auto', fontSize: 34, color: SOFT } },
      'Taisir Hassan',
    ),
  ]);
};

const [icon192, icon512, maskable, appleTouch, og] = await Promise.all([
  png(monogram(), 192),
  png(monogram(), 512),
  png(monogram({ bleed: true }), 512),
  png(monogram({ bleed: true }), 180),
  card(homeCard),
]);

await Promise.all([
  writeFile(out('favicon.svg'), monogram()),
  writeFile(out('icon-192.png'), icon192),
  writeFile(out('icon-512.png'), icon512),
  writeFile(out('icon-maskable-512.png'), maskable),
  writeFile(out('apple-touch-icon.png'), appleTouch),
  writeFile(out('cards/home.png'), og),
  ...projectCards.map(async (project) =>
    writeFile(out(`cards/${PAGES[project.page].card}.png`), await projectCard(project)),
  ),
]);

console.log(
  'Wrote favicon.svg, icon-192/512, icon-maskable-512, apple-touch-icon and the preview cards',
);
