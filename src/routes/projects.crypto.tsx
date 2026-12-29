import { createFileRoute } from '@tanstack/react-router';

import Bars from '#/components/case-study/Bars.tsx';
import CaseStudy, { Part } from '#/components/case-study/CaseStudy.tsx';
import ChipLayers from '#/components/case-study/ChipLayers.tsx';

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
        alt="Pairs of wide metal bars cross rows of tightly packed cells. A white rectangle marks a small area near the centre."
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
      The layout measures 683&nbsp;×&nbsp;226&nbsp;µm. The white box marks the
      46&nbsp;×&nbsp;32&nbsp;µm area you’ll see below, about 1% of the chip.
    </figcaption>
  </figure>
);

const CryptoPage = () => (
  <CaseStudy
    path="/projects/crypto"
    lead="At UW ASIC, I lead more than 30 University of Waterloo students designing a cryptography chip. Scroll down to lift off each layer of wiring and see the transistors underneath."
    figure={<Die />}
  >
    <ChipLayers />

    <Part title="Counting the cells">
      <p>
        The patch above contains about 1,100 transistors. Across the full layout we count about
        126,000, excluding the ones used as capacitors.
      </p>
      <p>
        We group transistors into small circuits called cells. A multiplexer picks which signal to
        pass along. A flip-flop remembers one bit. Buffers strengthen signals, while delay cells
        slow them down so they don’t arrive too early.
      </p>
      <Bars
        caption="About 8,100 logic cells, grouped by function"
        rows={[
          { label: 'Multiplexers', value: 1657 },
          { label: 'Flip-flops', value: 1597, highlight: true },
          { label: 'Delay cells', value: 800 },
          { label: 'Buffers', value: 607 },
          { label: 'Other logic cells', value: 3439 },
        ]}
      />
      <p>
        Filler cells and small capacitors occupy the remaining space. The capacitors help keep the
        supply voltage steady.
      </p>
    </Part>

    <Part title="An encryption request">
      <p>
        To encrypt a block of text, a processor tells our chip where to find it. The command travels
        over a serial link called SPI and includes three addresses in flash memory. Two point to the
        text and the key. The third tells the chip where to write the result.
      </p>
      <p>
        The chip reads the text and key from flash, encrypts the block with AES-256 and writes it
        back to flash. It then signals the processor that the job is done.
      </p>
    </Part>

    <Part title="The design so far">
      <p>
        Our goal is to encrypt and decrypt data with AES-256 and compute hashes with SHA-256. The
        version in our public repository, shown here, only encrypts. We haven’t connected the
        SHA-256 block yet.
      </p>
      <p>
        We use open-source tools to lay out the design for SkyWater’s 130&nbsp;nm process. We
        haven’t fabricated the chip yet.
      </p>
    </Part>
  </CaseStudy>
);

export const Route = createFileRoute('/projects/crypto')({
  component: CryptoPage,
});
