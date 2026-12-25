import { RotateCcw, RotateCw } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import { cn } from 'tailwind-variants';

import Render from '#/components/Render.tsx';
import { button } from '#/components/ui/button.ts';
import type { ModelName, Shot } from '#/data/experiences.ts';
import { useMediaQuery } from '#/hooks/useMediaQuery.ts';

import ViewerBoundary from './ViewerBoundary.tsx';

const ModelViewer = lazy(() => import('./ModelViewer.tsx'));

const turnButton =
  'grid size-11 place-items-center rounded-full text-soft transition-colors hover:bg-raised hover:text-ink';

interface ModelStageProps {
  shots: readonly Shot[];
  /** Whether to go live. Each live model holds a WebGL context, so keep it to a stage or two at a time */
  on: boolean;
  /** Asks to go live. Without it the stage does so once it's on screen, and has room to be turned
      with buttons too */
  onStart?: () => void;
  /** Fetched ahead of time, for the role further down the page */
  next?: ModelName | undefined;
  /** Rendered width of the still, as an <img sizes> value */
  sizes: string;
  className?: string;
}

/** A role's object: the still first, then its live model over it, to turn and set off */
const ModelStage = ({ shots, on, onStart, next, sizes, className }: ModelStageProps) => {
  // Which of the role's models is up; back to the first one at the next role
  const first = shots[0]!;
  const [pick, setPick] = useState({ role: first.model, shot: 0 });
  const shotIndex = pick.role === first.model ? pick.shot : 0;
  const { model, alt, action, undo } = shots[shotIndex] ?? first;

  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // three.js is only downloaded once the stage is on screen; the still covers the wait
  const [seen, setSeen] = useState(false);
  const [ready, setReady] = useState<ModelName | null>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      const onScreen = entry?.isIntersecting ?? false;
      setVisible(onScreen);
      if (onScreen) setSeen(true);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const mounted = on && seen;
  const live = mounted && ready === model;

  // How far the current model has been turned, in radians, and how often its animation has been set
  // off. The next one starts from the front again, and animates by itself once
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const fresh = { model, angle: 0, plays: reduceMotion && !onStart ? 0 : 1 };
  const [pose, setPose] = useState<typeof fresh | null>(null);
  const { angle, plays } = pose?.model === model ? pose : fresh;
  const turnBy = (radians: number) =>
    setPose((p) => {
      const current = p?.model === model ? p : fresh;
      return { ...current, angle: current.angle + radians };
    });
  const play = () => {
    if (on) setPose({ model, angle, plays: plays + 1 });
    else {
      setReady(null);
      setPose({ model, angle: 0, plays: 1 });
      onStart?.();
    }
  };

  const dragX = useRef(0);
  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!live || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragX.current = e.clientX;
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    turnBy((e.clientX - dragX.current) * 0.01);
    dragX.current = e.clientX;
  };

  // A stage that waits to be asked has to show its buttons from the start
  const hidden = !live && !onStart;

  return (
    <div className={className}>
      <div
        ref={stage}
        role="img"
        aria-label={alt}
        onPointerDown={startDrag}
        onPointerMove={drag}
        className={cn(
          'relative mx-auto aspect-square w-full max-w-[88dvh] touch-pan-y select-none',
          live && 'cursor-grab active:cursor-grabbing',
        )}
      >
        <Render
          key={model}
          model={model}
          sizes={sizes}
          className={cn(
            'absolute inset-0 size-full transition-opacity duration-300 starting:opacity-0',
            live && 'opacity-0',
          )}
        />
        {mounted && (
          <ViewerBoundary model={model} onFail={() => setReady(null)}>
            <Suspense fallback={null}>
              <div
                className={cn(
                  'absolute inset-0 transition-opacity duration-300',
                  !live && 'opacity-0',
                )}
              >
                <ModelViewer
                  model={model}
                  next={live ? next : undefined}
                  angle={angle}
                  plays={plays}
                  visible={visible}
                  onReady={setReady}
                />
              </div>
            </Suspense>
          </ViewerBoundary>
        )}
      </div>
      <div
        className={cn(
          'flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[0.95rem] transition-[opacity,visibility] duration-300',
          hidden && 'invisible opacity-0',
        )}
      >
        {shots.length > 1 && (
          <div role="group" aria-label="Model" className="flex rounded-full bg-raised p-1">
            {shots.map((shot, i) => (
              <button
                key={shot.model}
                type="button"
                aria-pressed={i === shotIndex}
                onClick={() => setPick({ role: first.model, shot: i })}
                className={cn(
                  'min-h-9 rounded-full px-4 font-medium transition-colors',
                  i === shotIndex ? 'bg-ink text-paper' : 'text-soft hover:text-ink',
                )}
              >
                {shot.name}
              </button>
            ))}
          </div>
        )}
        {action && (
          <button type="button" className={button()} onClick={play}>
            {undo && on && plays % 2 === 1 ? undo : action}
          </button>
        )}
        {!onStart && (
          <div className="flex items-center gap-1 text-soft">
            <button
              type="button"
              aria-label="Turn the model left"
              className={turnButton}
              onClick={() => turnBy(-Math.PI / 4)}
            >
              <RotateCw size={18} aria-hidden="true" />
            </button>
            Drag to turn
            <button
              type="button"
              aria-label="Turn the model right"
              className={turnButton}
              onClick={() => turnBy(Math.PI / 4)}
            >
              <RotateCcw size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ModelStage;
