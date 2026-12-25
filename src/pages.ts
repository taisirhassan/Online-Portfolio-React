/** What search results and link previews say about each page. scripts/prerender.ts writes a page for
    every entry, and `pnpm assets` draws its preview card */
export const PAGES = {
  '/': {
    title: 'Taisir Hassan, computer engineering student',
    description:
      'I’m Taisir Hassan, a third-year computer engineering student at the University of Waterloo. I worked on AutoShift at Tesla and shipped security tools for AI apps at Microsoft.',
    card: 'home',
    cardAlt:
      'Taisir Hassan, with 3D renders of a gold robotaxi, a satellite, a rocket, a vault, a shield and a chip',
  },
  '/now': {
    title: 'Now | Taisir Hassan',
    description: 'What I’m working on at the moment.',
    card: 'home',
    cardAlt:
      'Taisir Hassan, with 3D renders of a gold robotaxi, a satellite, a rocket, a vault, a shield and a chip',
  },
  '/projects/llaccel': {
    title: 'llaccel | Taisir Hassan',
    description:
      'I designed a chip for language models and wrote a compiler for it in C++ with MLIR. I’ve only run the chip in simulation so far.',
    card: 'llaccel',
    cardAlt: 'llaccel, with a 3D render of a chip package with its lid off',
  },
  '/projects/pihive': {
    title: 'PiHive | Taisir Hassan',
    description:
      'Over a weekend, four of us built a cluster of eight Raspberry Pis to run models too big for a single Pi.',
    card: 'pihive',
    cardAlt: 'PiHive, with its chat dashboard',
  },
  '/projects/mandelbrot': {
    title: 'Mandelbrot chip | Taisir Hassan',
    description:
      'A partner and I designed a chip that draws the Mandelbrot set. Explore it in your browser with the chip’s own arithmetic.',
    card: 'mandelbrot',
    cardAlt: 'The Mandelbrot set as the chip draws it',
  },
  '/projects/crypto': {
    title: 'AES and SHA-256 chip | Taisir Hassan',
    description:
      'I lead a team of more than 30 students building a cryptography chip. Take its real layout apart one layer at a time.',
    card: 'crypto',
    cardAlt: 'A patch of the chip’s layout in 3D, with coloured layers of wiring',
  },
} as const;

export type PagePath = keyof typeof PAGES;
