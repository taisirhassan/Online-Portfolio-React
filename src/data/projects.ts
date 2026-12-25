import type { PagePath } from '../pages.ts';

export type Track = 'software' | 'hardware';

export type Media =
  /** A 4:3 picture in public/media; `dark` replaces it on the dark theme */
  | { kind: 'image'; src: string; dark?: string; alt: string }
  /** public/media/<name>.mp4, with a .webp of its first frame */
  | { kind: 'video'; name: string; alt: string }
  /** The Mandelbrot chip's own frames, to zoom through */
  | { kind: 'zoom' }
  /** A recording of llaccel's engines at work */
  | { kind: 'engines' };

export interface Project {
  id: string;
  title: string;
  blurb: string;
  stack: string[];
  tracks: Track[];
  repo?: string;
  /** Its own page, when there's more to tell */
  page?: Extract<PagePath, `/projects/${string}`>;
  award?: string;
  /** Projects with a picture are shown large; the rest go in the list below them */
  media?: Media;
}

export const PROJECTS: Project[] = [
  {
    id: 'llaccel',
    title: 'llaccel',
    blurb:
      'I designed a chip to run Llama and Qwen and wrote its compiler. In simulation, the chip spent most of its time waiting for data. Letting it request more data at once made a small test model generate text 1.58× faster.',
    stack: ['SystemVerilog', 'C++', 'MLIR', 'Verilator', 'Python'],
    tracks: ['hardware', 'software'],
    repo: 'https://github.com/taisirhassan/llaccel',
    page: '/projects/llaccel',
    media: { kind: 'engines' },
  },
  {
    id: 'pihive',
    title: 'PiHive',
    blurb:
      'Four of us built a cluster of eight Raspberry Pis that can split a language model between boards. It runs a 17 GB Qwen model we fine-tuned. I built the dashboard and wrote most of the routing and failover code.',
    stack: ['Python', 'C++', 'Ansible', 'React'],
    tracks: ['software'],
    repo: 'https://github.com/mariamelsahharr/htn-2026-dist-inf',
    page: '/projects/pihive',
    award: 'Hack the North 2026 winner',
    media: {
      kind: 'image',
      src: 'pihive-light',
      dark: 'pihive-dark',
      alt: 'PiHive’s dashboard shows the Pis generating 23.1 tokens per second alongside provider speeds and a chart of the last 24 answers',
    },
  },
  {
    id: 'mandelbrot',
    title: 'Mandelbrot Explorer on TinyTapeout',
    blurb:
      'For Waterloo’s ECE 298A, a partner and I designed a chip that draws the Mandelbrot set on a VGA display. It zooms to 262,144× in simulation and keeps the screen refreshing as the details fill in.',
    stack: ['SystemVerilog', 'Verilator', 'cocotb', 'C++', 'MicroPython'],
    tracks: ['hardware'],
    repo: 'https://github.com/e-im/ece298a',
    page: '/projects/mandelbrot',
    media: { kind: 'zoom' },
  },
  {
    id: 'crypto',
    title: 'SHA-256 and AES-256 ASIC',
    blurb:
      'I lead a team of more than 30 students building a cryptography chip. It hashes data with SHA-256 and uses AES-256 for encryption and decryption. We use open-source tools to turn our SystemVerilog design into a physical layout for fabrication.',
    stack: ['SystemVerilog', 'OpenLane', 'Yosys', 'OpenROAD', 'cocotb'],
    tracks: ['hardware'],
    repo: 'https://github.com/UW-ASIC/Crypto-Digital-Top',
    page: '/projects/crypto',
    media: {
      kind: 'video',
      name: 'crypto',
      alt: 'A 3D view of the chip layout separates the wiring layers above the transistors, then stacks them back up',
    },
  },
  {
    id: 'rpm',
    title: 'Remote Process Monitor',
    blurb:
      'This web dashboard shows what’s running on a QNX system. Live graphs track CPU and memory use for each process.',
    stack: ['QNX', 'C++', 'WebSockets', 'React'],
    tracks: ['software'],
    repo: 'https://github.com/EricHayter/qnx-rpm',
    award: 'Best Use of QNX, cuHacking 6',
    media: {
      kind: 'image',
      src: 'rpm',
      alt: 'Live graphs of CPU and memory use for one QNX process',
    },
  },
  {
    id: 'ocp-mx',
    title: 'Microscaling FP accumulator',
    blurb:
      'This circuit multiplies small floating-point numbers (OCP FP4 and FP6) and sums the products in carry-save form. It returns a 32-bit result (FP32). The layout was placed and routed for TSMC 65 nm.',
    stack: ['SystemVerilog', 'Python', 'Synopsys DC', 'Cadence Innovus'],
    tracks: ['hardware'],
  },
  {
    id: 'ura-eda',
    title: 'Boolean logic optimization',
    blurb:
      'I studied how to make circuits smaller by simplifying their logic. My undergraduate research used the Espresso algorithm and weak division.',
    stack: ['Scala', 'Verilog', 'SystemVerilog'],
    tracks: ['hardware'],
    repo: 'https://git.uwaterloo.ca/MarkAagaard/functional-eda',
  },
  {
    id: 'cipherstream',
    title: 'CipherStream',
    blurb:
      'CipherStream sends files directly between two computers. It uses Rust and libp2p, with no server in the middle.',
    stack: ['Rust', 'libp2p', 'Cryptography'],
    tracks: ['software'],
    repo: 'https://github.com/taisirhassan/cipherstream',
  },
  {
    id: 'riscv',
    title: 'RISC-V core',
    blurb:
      'For Waterloo’s ECE 320, I built a 32-bit RISC-V processor. It detects when instructions in its five-stage pipeline could interfere with each other.',
    stack: ['Verilog', 'GTKWave', 'Icarus Verilog'],
    tracks: ['hardware'],
  },
];
