import { cn } from 'tailwind-variants';

import { useActiveSection } from '#/hooks/useActiveSection.ts';

// Stills from scripts/blender/layout_layers.py, bottom first. They share an orthographic camera, so
// sliding one up the page looks the same as lifting that layer off the chip
const WIDTH = 1600;
const HEIGHT = 1070;

interface Step {
  id: string;
  /** The highest layer still on the chip */
  level: number;
  /** The colour it's drawn in */
  colour: string;
  title: string;
  text: string;
}

const steps: Step[] = [
  {
    id: 'layer-power',
    level: 5,
    colour: '#ffb52e',
    title: 'Metal 4 · Power rails',
    text: 'Power and ground bars run in pairs every 38.87 µm. This layer also has 19 mm of vertical wire.',
  },
  {
    id: 'layer-metal-3',
    level: 4,
    colour: '#21c7b5',
    title: 'Metal 3 · Long runs',
    text: 'The teal wires connect distant cells. They run left to right for a total of 70 mm.',
  },
  {
    id: 'layer-metal-2',
    level: 3,
    colour: '#ff5fa2',
    title: 'Metal 2 · Crossing wires',
    text: 'The pink wires run vertically for 129 mm in total. They cross above the blue wires without touching.',
  },
  {
    id: 'layer-metal-1',
    level: 2,
    colour: '#2f7bff',
    title: 'Metal 1 · Nearby cells',
    text: 'The busiest layer has 182 mm of horizontal wire. It joins nearby cells and powers each row.',
  },
  {
    id: 'layer-local',
    level: 1,
    colour: '#7d5bd6',
    title: 'Local interconnect',
    text: 'Short purple strips join transistors inside a cell. The blue wires above connect the cells.',
  },
  {
    id: 'layer-transistors',
    level: 0,
    colour: '#d8453b',
    title: 'Transistor gates',
    text: 'Where red polysilicon crosses green diffusion, a transistor forms. Its gate is 0.15 µm long.',
  },
];
const ids = steps.map((step) => step.id);
const levels = steps.map((step) => step.level).toReversed();

/** A patch of the chip that comes apart from the top as you scroll through what each layer does */
const ChipLayers = () => {
  // A step counts once its text is well into view. On upright phones the chip covers the top half
  const active = useActiveSection(ids, { line: 0.8 });
  const level = steps.find((step) => step.id === active)?.level ?? null;

  return (
    <div className="gap-x-10 lg:gap-x-16 side:grid side:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
      <div className="sticky top-15 z-10 -mx-(--gutter) self-start bg-paper px-(--gutter) pt-[min(17%,12dvh)] pb-4 side:order-last side:mx-0 side:px-0 side:pt-[max(min(17%,16dvh),calc(50dvh-24vw))]">
        {/* The 250px leave room for the header and a step's text on windows under 570px tall */}
        <div
          role="img"
          aria-label="A 3D view of a patch of the chip. As you scroll, each layer of wiring lifts away to reveal the transistors underneath."
          className="relative mx-auto w-full max-w-[min(100%,56dvh,100dvh-250px)] side:max-w-[96dvh]"
          style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
        >
          {levels.map((at) => {
            const lifted = level !== null && at === level && at > 0;
            const gone = level !== null && at > level;
            return (
              <img
                key={at}
                src={`/media/crypto-layer-${at}.webp`}
                srcSet={`/media/crypto-layer-${at}-800.webp 800w, /media/crypto-layer-${at}.webp 1600w`}
                sizes="auto, (min-width: 64rem) min(49vw, 708px, 96dvh), min(92vw, 56dvh)"
                alt=""
                width={WIDTH}
                height={HEIGHT}
                loading="lazy"
                decoding="async"
                className={cn(
                  'absolute inset-0 size-full transition-[translate,opacity,filter] duration-700 ease-out-expo',
                  lifted && '-translate-y-[16%]',
                  gone && '-translate-y-[34%] opacity-0',
                  level !== null && at < level && 'brightness-[0.62] saturate-[0.65]',
                )}
              />
            );
          })}
        </div>
      </div>
      <ol>
        {steps.map((step) => (
          <li
            key={step.id}
            className="flex min-h-[46dvh] flex-col justify-center side:min-h-[78dvh] side:last:min-h-[60dvh]"
          >
            <div
              id={step.id}
              className={cn(
                // A link to a step puts it below the chip, or level with the middle of it. Short windows
                // have it higher, to fit all of the text
                'scroll-mt-[min(min(17vw,12dvh)+min(67vw,38dvh,67dvh-167px)+1.5rem,100dvh-246px)] transition-opacity duration-500 side:scroll-mt-[clamp(-10px,50dvh-178px,25dvh)]',
                active !== null && active !== step.id && 'opacity-65',
              )}
            >
              <h2 className="flex items-center gap-3 type-heading">
                <span
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-full"
                  style={{ background: step.colour }}
                />
                {step.title}
              </h2>
              <p className="mt-3 max-w-[40ch] text-[1.15rem] leading-[1.45]">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default ChipLayers;
