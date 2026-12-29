import BitGo from '@thesvg/react/bitgo-badge';
import Cohere from '@thesvg/react/cohere';
import Microsoft from '@thesvg/react/microsoft';
import Tesla from '@thesvg/react/tesla';
import type { ReactNode } from 'react';

import type { CompanyId } from '#/data/experiences.ts';

/* theSVG has four of these. It doesn't have the other three: Playfair's is its own SVG, and Telesat
   and Waterloo Rocketry only publish PNGs, so theirs are redrawn from those. Marks that would sink
   into the dark theme turn white there */
const logos: Record<CompanyId, ReactNode> = {
  // Padded: a full square looks bigger than the other marks at the same size
  microsoft: <Microsoft viewBox="-18 -18 292 292" />,
  tesla: <Tesla />,
  bitgo: <BitGo />,
  telesat: (
    <svg viewBox="4 36 297 229.5">
      <path
        fill="light-dark(#1d2b50, #fff)"
        fillRule="evenodd"
        d="M142.2 36h69.3L236 145.5l63-20.5 1.8 4-60.8 33.8 17 75.7-5.2 26.7H205l-13.2-76L54.8 265H4.2L15 231ZM169.8 84 185 161.8l-81 26Z"
      />
    </svg>
  ),
  rocketry: (
    <svg viewBox="0 0 512 512">
      <path
        fill="light-dark(#000, #fff)"
        fillRule="evenodd"
        d="m256 38.8 51.2 92.2 49-21.2-12.4 134.4 63.7-56.4 11.3 30.7Q355.2 292.8 310.5 373 270 304 256 209q-14 95-54.5 164-44.7-80.2-108.3-154.5l11.3-30.7 63.7 56.4-12.4-134.4 49 21.2Zm0 63 27 86.7q-11.2-13.7-27-14-15.8.3-27 14Z"
      />
      <path
        fill="#e4b429"
        d="M256 354.2q21.8 46 63.5 88.3 40-116.5 117-215.5l67-13-23 89.8 32 17.2-145.7 95 17.4 57.2L256 457.8l-128.2 15.4 17.4-57.2L-.5 321l32-17.2-23-89.8 67 13q77 99 117 215.5 41.7-42.3 63.5-88.3Z"
      />
    </svg>
  ),
  // Its colours are inline styles, hence the !
  cohere: <Cohere className="[[data-theme=dark]_&_path]:fill-white!" />,
  playfair: (
    <svg viewBox="0 0 176 198">
      <path
        fill="#088c67"
        d="M94.081 14.57c37.325 0 67.8 30.838 67.8 68.89s-30.336 68.89-67.8 68.89H61.09a15 15 0 0 0-10.227 3.536l-30.894 26.453a3.5 3.5 0 0 1-2.516.99 4.1 4.1 0 0 1-4.054-4.102V83.46c0-38.052 30.335-68.89 67.8-68.89h12.882Zm0-14.57H82.059C36.766 0 0 37.486 0 83.601v95.767c0 10.326 8.248 18.672 18.313 18.672 4.334 0 8.527-1.556 11.743-4.526l30.894-26.453h32.991c45.293 0 82.059-37.486 82.059-83.46C176.139 37.486 139.374 0 94.081 0ZM76.467 59.272c-3.495 0-6.43 2.97-6.43 6.507v38.9c0 3.537 2.935 6.507 6.43 6.507s6.43-2.97 6.43-6.507v-38.9c0-3.678-2.935-6.507-6.43-6.507ZM54.24 72.144c-3.495 0-6.431 2.97-6.431 6.507v40.598c0 3.536 2.936 6.507 6.431 6.507s6.43-2.971 6.43-6.507V78.65c-.139-3.536-2.935-6.507-6.43-6.507ZM121.201 51.066c-3.495 0-6.431 2.971-6.431 6.507v47.106c0 3.536 2.936 6.507 6.431 6.507 3.494 0 6.43-2.971 6.43-6.507V57.573c-.14-3.536-2.936-6.507-6.43-6.507Z"
      />
      <path
        fill="#ff596a"
        d="M98.834 86.713c-3.495 0-6.43 2.971-6.43 6.507v25.887c0 3.537 2.935 6.507 6.43 6.507s6.431-2.97 6.431-6.507V93.221c0-3.537-2.936-6.508-6.431-6.508Z"
      />
    </svg>
  ),
};

/** Decorative: always shown beside the company's name */
const CompanyLogo = ({ company }: { company: CompanyId }) => (
  <span aria-hidden="true" className="size-[1.15em] shrink-0 [&>svg]:size-full">
    {logos[company]}
  </span>
);

export default CompanyLogo;
