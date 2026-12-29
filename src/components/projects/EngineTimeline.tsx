import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { cn } from 'tailwind-variants';

import { LOADING_AHEAD, ONE_AT_A_TIME, type Engine } from '#/data/llaccel.ts';

/** Clock cycles across the full width; both runs share it, so the shorter one ends sooner */
const AXIS = 70_000;

const engines: { id: Engine; label: string }[] = [
  { id: 'memory', label: 'Memory' },
  { id: 'matrix', label: 'Matrix' },
  { id: 'attention', label: 'Attention' },
  { id: 'vector', label: 'Vector' },
];

const runs = [
  { label: 'No overlap', ...ONE_AT_A_TIME },
  { label: 'Overlap', ...LOADING_AHEAD },
].map(({ label, cycles, busy }) => ({
  label,
  cycles,
  lanes: engines.map(({ id, label: name }) => {
    const spans = busy[id];
    let path = '';
    let total = 0;
    for (let i = 0; i < spans.length; i += 2) {
      path += `M${spans[i]!} 0h${spans[i + 1]!}v1h-${spans[i + 1]!}z`;
      total += spans[i + 1]!;
    }
    return { id, name, spans, path, share: Math.round((100 * total) / cycles) };
  }),
}));

type TimedRun = (typeof runs)[number];

const count = (cycles: number) => cycles.toLocaleString('en-US');

const list = new Intl.ListFormat('en', { type: 'conjunction' });

/** What a run is doing at a moment, in words */
const describe = (run: TimedRun, cycle: number) => {
  if (cycle > run.cycles) return 'finished';
  const working = run.lanes
    .filter(({ spans }) =>
      spans.some((start, i) => i % 2 === 0 && cycle >= start && cycle < start + spans[i + 1]!),
    )
    .map((lane) => lane.name.toLowerCase());
  return working.length ? list.format(working) : 'all idle';
};

/** When each part of llaccel was working while it wrote one token, with the compiler's two ways of
    ordering the same work. It plays back once when it comes into view */
const EngineTimeline = ({ className }: { className?: string }) => {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [replays, setReplays] = useState(0);
  // The moment under the pointer
  const [cycle, setCycle] = useState<number | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setCycle(Math.round(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * AXIS));
  };
  const paused = !seen && '[animation-play-state:paused]';

  return (
    <div
      ref={root}
      className={cn('@container rounded-2xl bg-raised p-5 text-[0.95rem] sm:p-6', className)}
    >
      <div className="relative">
        {runs.map((run) => (
          <div key={run.label} className="not-first:mt-6">
            <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-medium">{run.label}</span>
              <span className="tabular-nums">{count(run.cycles)} cycles</span>
            </p>
            <ul>
              {run.lanes.map(({ id, name, path, share }) => (
                <li
                  key={id}
                  className="grid h-6 grid-cols-[4.9rem_1fr_2.9rem] items-center @2xl:h-8"
                >
                  <span className="text-soft">{name}</span>
                  <svg
                    key={replays}
                    viewBox={`0 0 ${AXIS} 1`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className={cn(
                      'h-3.5 w-full animate-play-back @2xl:h-5',
                      id === 'memory' ? 'text-mark' : 'text-ink',
                      paused,
                    )}
                  >
                    <path d={path} fill="currentColor" />
                  </svg>
                  <span className="text-right text-soft tabular-nums">
                    {share}%<span className="sr-only"> busy</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {/* Lies over the bars of both runs */}
        <div
          aria-hidden="true"
          onPointerDown={point}
          onPointerMove={point}
          onPointerLeave={() => setCycle(null)}
          className="absolute inset-y-0 right-[2.9rem] left-[4.9rem] cursor-crosshair touch-pan-y overflow-x-clip"
        >
          <div
            key={replays}
            className={cn('absolute inset-0 animate-playhead border-l border-ink/60', paused)}
          />
          {cycle !== null && (
            <div
              className="absolute inset-y-0 border-l border-ink"
              style={{ left: `${(100 * cycle) / AXIS}%` }}
            />
          )}
        </div>
      </div>
      <div className="mt-4 flex min-h-11 items-center justify-between gap-4 text-soft">
        {cycle === null ? (
          <p>
            Two simulations of one token. Each percentage is the share of time that engine was busy.
          </p>
        ) : (
          <p className="tabular-nums">
            Cycle {count(cycle)}. {runs.map((r) => `${r.label}: ${describe(r, cycle)}`).join('. ')}.
          </p>
        )}
        <button
          type="button"
          aria-label="Replay both runs"
          onClick={() => setReplays((n) => n + 1)}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-paper text-ink"
        >
          <RotateCcw size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default EngineTimeline;
