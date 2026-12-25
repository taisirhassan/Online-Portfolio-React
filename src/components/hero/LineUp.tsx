import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { cn } from 'tailwind-variants';

import Render from '#/components/Render.tsx';
import SectionLink from '#/components/SectionLink.tsx';
import ViewerBoundary from '#/components/work/ViewerBoundary.tsx';
import type { ModelName } from '#/data/experiences.ts';
import { useMediaQuery } from '#/hooks/useMediaQuery.ts';

const ModelViewer = lazy(() => import('#/components/work/ModelViewer.tsx'));

interface Piece {
  model: ModelName;
  /** Who or what it was for; the caption under it */
  name: string;
  /** Id of the role or project it stands for */
  target: string;
  /** Share of the still's width and height the object itself takes up, so the line-up packs evenly
      and only the object reacts to the pointer */
  span: number;
  tall: number;
}

const lineup: Piece[] = [
  { model: 'cybercab', name: 'Tesla', target: 'tesla', span: 0.82, tall: 0.46 },
  { model: 'rocket', name: 'Waterloo Rocketry', target: 'rocketry', span: 0.4, tall: 0.89 },
  { model: 'satellite', name: 'Telesat', target: 'telesat', span: 0.82, tall: 0.78 },
  { model: 'vault', name: 'BitGo', target: 'bitgo', span: 0.58, tall: 0.71 },
  { model: 'shield', name: 'Microsoft', target: 'microsoft', span: 0.52, tall: 0.86 },
  { model: 'chip', name: 'llaccel', target: 'llaccel', span: 0.8, tall: 0.79 },
];

const width = (pieces: Piece[]) => pieces.reduce((sum, { span }) => sum + span, 0);

/** How far a piece's middle is from the middle of the row, in stills */
const middle = (model: ModelName) => {
  const index = lineup.findIndex((piece) => piece.model === model);
  return width(lineup.slice(0, index)) + lineup[index]!.span / 2 - width(lineup) / 2;
};

/** How long the pointer has to stay on an object before it comes to life, in ms */
const DWELL = 120;
/** How much larger the object being pointed at gets */
const GROW = 1.07;
/** Moving the pointer further than this, in pixels, turns the object instead of following its link */
const SLOP = 4;

interface LineUpProps {
  /** The object being pointed at, here or in the text above */
  active: ModelName | null;
  point: (
    model: ModelName,
  ) => Pick<ComponentProps<'a'>, 'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur'>;
}

/** Everything in one row, each object a link to its story. With a mouse, the one being pointed at
    turns into its live model, to drag around */
const LineUp = ({ active, point }: LineUpProps) => {
  const canTurn = useMediaQuery('(min-width: 40rem) and (hover: hover) and (pointer: fine)');
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  // One viewer moves from object to object. Every visit starts from the front again
  const [visit, setVisit] = useState<{ id: number; model: ModelName; angle: number } | null>(null);
  const [ready, setReady] = useState<number | null>(null);

  useEffect(() => {
    if (!canTurn || !active) return;
    const timer = setTimeout(() => {
      setVisit((last) => ({ id: (last?.id ?? 0) + 1, model: active, angle: 0 }));
    }, DWELL);
    return () => {
      clearTimeout(timer);
      setReady(null);
    };
  }, [canTurn, active]);

  const live = canTurn && active !== null && visit?.model === active && visit.id === ready;

  // Where the mouse went down on a live object, where it was last, and whether it has gone far enough
  // to be a drag
  const drag = useRef<{ from: [number, number]; x: number; far: boolean } | null>(null);
  const startDrag = (e: PointerEvent<HTMLAnchorElement>) => {
    drag.current = null;
    if (!live || e.button !== 0 || e.pointerType === 'touch') return;
    drag.current = { from: [e.clientX, e.clientY], x: e.clientX, far: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const turn = (e: PointerEvent<HTMLAnchorElement>) => {
    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { from, x, far } = drag.current;
    const by = e.clientX - x;
    const distance = Math.hypot(e.clientX - from[0], e.clientY - from[1]);
    drag.current = { from, x: e.clientX, far: far || distance > SLOP };
    setVisit((last) => last && { ...last, angle: last.angle + by * 0.01 });
  };
  const skipAfterDrag = (e: MouseEvent) => {
    // Pressing Enter clicks too, without a pointer
    if (!drag.current?.far || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="@container mx-auto max-w-[1480px] px-gutter">
      {/* --unit is the width of one square still */}
      <div className="relative [--unit:calc(100cqw/2.14)] sm:[--unit:calc(100cqw/3.98)]">
        <ul
          aria-label="What I’ve worked on"
          className="flex flex-wrap justify-center sm:flex-nowrap"
        >
          {lineup.map(({ model, name, target, span, tall }, i) => (
            <li
              key={model}
              onClickCapture={skipAfterDrag}
              className="relative h-[calc(var(--unit)*0.96+1rem)]"
              style={{ width: `calc(var(--unit) * ${span})` }}
            >
              <SectionLink
                to={target}
                {...point(model)}
                onPointerDown={startDrag}
                onPointerMove={turn}
                onPointerCancel={() => {
                  drag.current = null;
                }}
                draggable={false}
                className={cn(
                  'absolute inset-x-0 bottom-0 flex animate-set-down items-end justify-center select-none',
                  live && active === model && 'cursor-grab active:cursor-grabbing',
                )}
                style={{
                  height: `calc(var(--unit) * ${tall} + 1rem)`,
                  animationDelay: `${120 + i * 70}ms`,
                }}
              >
                <Render
                  model={model}
                  eager
                  sizes="(min-width: 1480px) 348px, (min-width: 640px) 24vw, 43vw"
                  className={cn(
                    'pointer-events-none absolute bottom-4 left-1/2 w-(--unit) max-w-none origin-[50%_82%] -translate-x-1/2 transition-[opacity,scale] duration-500 ease-out-expo',
                    active && active !== model && 'opacity-30',
                    active === model && 'scale-[1.07]',
                    active === model && live && 'opacity-0',
                  )}
                />
                <span
                  className={cn(
                    'relative text-[clamp(0.8rem,1.1vw,0.95rem)] leading-none whitespace-nowrap transition-colors duration-300',
                    active === model ? 'text-ink' : 'text-soft',
                  )}
                >
                  {name}
                </span>
              </SectionLink>
            </li>
          ))}
        </ul>
        {canTurn && visit && (
          // Lies exactly over the enlarged still, which grows from a point 82% of the way down
          <div
            aria-hidden="true"
            className={cn(
              // The shadow of an open door runs off the bottom, so it fades out there
              'pointer-events-none absolute aspect-square -translate-x-1/2 mask-b-from-90% transition-opacity duration-300',
              !live && 'opacity-0',
            )}
            style={{
              width: `calc(var(--unit) * ${GROW})`,
              left: `calc(50% + var(--unit) * ${middle(visit.model)})`,
              bottom: `calc(1rem - var(--unit) * ${(GROW - 1) * 0.18})`,
            }}
          >
            <ViewerBoundary model={visit.model} onFail={() => setReady(null)}>
              <Suspense fallback={null}>
                <ModelViewer
                  model={visit.model}
                  visit={visit.id}
                  angle={visit.angle}
                  plays={reduceMotion ? 0 : 1}
                  visible={visit.model === active}
                  onReady={() => setReady(visit.id)}
                />
              </Suspense>
            </ViewerBoundary>
          </div>
        )}
      </div>
    </div>
  );
};

export default LineUp;
