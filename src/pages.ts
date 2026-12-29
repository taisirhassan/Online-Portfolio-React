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
    title: 'Mandelbrot explorer on TinyTapeout | Taisir Hassan',
    description:
      'A partner and I designed a chip that draws the Mandelbrot set. Zoom in 262,144× in your browser using the same math as our 28-bit design.',
    card: 'mandelbrot',
    cardAlt: 'A close-up of the Mandelbrot set with bright bands of colour tracing its edge',
  },
  '/projects/crypto': {
    title: 'UW ASIC cryptography chip | Taisir Hassan',
    description:
      'I lead more than 30 students designing a cryptography chip at Waterloo. Scroll through the wiring in our layout down to the individual transistors.',
    card: 'crypto',
    cardAlt:
      'Wide gold power rails crossing layers of fine wires in a 3D view of the cryptography chip',
  },
} as const;

export type PagePath = keyof typeof PAGES;
