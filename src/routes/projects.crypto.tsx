import { createFileRoute } from '@tanstack/react-router';

import Bars from '#/components/case-study/Bars.tsx';
import CaseStudy, { Part } from '#/components/case-study/CaseStudy.tsx';
import ChipLayers from '#/components/projects/ChipLayers.tsx';

// The patch below is 46 by 32 µm around (327, 105) on a die of 682.64 by 225.76 µm, from the bottom left
const patch = {
  left: `${((327 - 23) / 682.64) * 100}%`,
  bottom: `${((105 - 16) / 225.76) * 100}%`,
  width: `${(46 / 682.64) * 100}%`,
  height: `${(32 / 225.76) * 100}%`,
};

const Die = () => (
  <figure>
    <div className="relative">
      <img
        src="/media/crypto-die.webp"
        alt="The whole chip from above: rows of cells under a dense mesh of wiring, with pairs of power bars at even steps"
        width={1365}
        height={451}
        className="w-full rounded-lg"
      />
      <span
        aria-hidden="true"
        className="absolute rounded-[2px] outline-3 outline-white"
        style={patch}
      />
    </div>
    <figcaption className="mt-3 text-[0.95rem] text-soft">
      The whole layout, 683 by 226 µm. The white box marks the patch below.
    </figcaption>
  </figure>
);

const CryptoPage = () => (
  <CaseStudy
    path="/projects/crypto"
    lead="I lead a team of more than 30 students building a cryptography chip. Here’s a piece of its real layout, taken apart one layer at a time."
    figure={<Die />}
  >
    <ChipLayers />

    <Part title="What’s on it">
      <p>
        The layout has about 8,100 working cells. The rest of the space holds filler and small
        capacitors that steady the power.
      </p>
      <Bars
        caption="Cells in the published layout, by what they do"
        rows={[
          { label: 'Choose between signals', value: 1657 },
          { label: 'Store one bit', value: 1597, highlight: true },
          { label: 'Delay a signal', value: 800 },
          { label: 'Strengthen a signal', value: 607 },
          { label: 'Other logic', value: 3439 },
        ]}
      />
    </Part>

    <Part title="Encrypting a block">
      <p>
        A processor sends the chip three addresses in flash memory: where the key is, where the text
        is and where to put the result. The chip does the rest by itself.
      </p>
    </Part>

    <Part title="What’s left">
      <p>
        This is the version in our public repository. It encrypts with AES-256. SHA-256 and
        decryption aren’t connected yet.
      </p>
    </Part>
  </CaseStudy>
);

export const Route = createFileRoute('/projects/crypto')({
  component: CryptoPage,
});
