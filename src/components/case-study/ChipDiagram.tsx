import { ArrowDown, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from 'tailwind-variants';

const steps = [
  ['Quantize', 'Store each learned value, or weight, in 8 bits.'],
  ['Fuse', 'Combine operations that can run together.'],
  ['Tile', 'Split large matrices into blocks that fit on the chip.'],
  ['Place', 'Assign each block a spot in memory.'],
  ['Schedule', 'Load the next block while the chip works on this one.'],
] as const;

const Block = ({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children: ReactNode;
}) => (
  <div className={cn('rounded-lg border border-line bg-paper px-4 py-3', className)}>
    <p className="font-medium">{name}</p>
    <p className="text-[0.95rem] leading-snug text-soft">{children}</p>
  </div>
);

/** What the compiler does and which parts of the chip carry it out */
const ChipDiagram = () => (
  <div className="grid items-stretch gap-3 xl:grid-cols-[minmax(0,5fr)_auto_minmax(0,8fr)]">
    <div className="flex flex-col rounded-2xl bg-raised p-5">
      <h3 className="font-medium">How the compiler prepares the model</h3>
      <ol className="mt-3 flex flex-1 flex-col justify-between gap-3">
        {steps.map(([name, what]) => (
          <li key={name}>
            <p className="font-medium">{name}</p>
            <p className="text-[0.95rem] leading-snug text-soft">{what}</p>
          </li>
        ))}
      </ol>
    </div>
    <div className="grid place-items-center text-soft">
      <ArrowRight size={22} aria-hidden="true" className="max-xl:hidden" />
      <ArrowDown size={22} aria-hidden="true" className="xl:hidden" />
    </div>
    <div className="flex flex-col rounded-2xl bg-raised p-5">
      <h3 className="font-medium">How the chip runs it</h3>
      <div className="mt-3 flex flex-1 flex-col gap-2">
        <Block name="Command processor">Starts each engine when the data it needs is ready.</Block>
        <div className="grid flex-1 gap-2 sm:grid-cols-3">
          <Block name="Matrix">A 16×16 grid of 256 multipliers for 8-bit integers.</Block>
          <Block name="Attention">64 lanes read data from earlier tokens in external memory.</Block>
          <Block name="Vector">16 lanes work on lists of numbers.</Block>
        </div>
        <Block name="On-chip memory">
          The engines share 1 MiB of fast memory (SRAM) split into 16 banks.
        </Block>
        <Block name="Memory engine" className="border-mark">
          Moves weights between the chip and external memory.
        </Block>
      </div>
      <ArrowDown size={18} aria-hidden="true" className="mx-auto my-2 text-soft" />
      <Block name="External memory (DRAM)">
        Holds the program and weights along with data from earlier tokens.
      </Block>
    </div>
  </div>
);

export default ChipDiagram;
