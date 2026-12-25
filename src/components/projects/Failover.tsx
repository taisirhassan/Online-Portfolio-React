import { useState } from 'react';
import { cn } from 'tailwind-variants';

const COUNT = 8;
const pis = Array.from({ length: COUNT }, (_, i) => i + 1);
/** Pi 1 takes the requests and leads the rest */
const LEADER = 1;

type Split = 'slices' | 'layers';

const splits: { id: Split; label: string; counts: number[]; what: string }[] = [
  {
    id: 'slices',
    label: 'Split each layer',
    counts: [8, 4, 2],
    what: 'The Pis work on each layer together. Here, the math divides evenly across 8, 4 or 2 Pis.',
  },
  {
    id: 'layers',
    label: 'Assign whole layers',
    counts: [8, 7, 6, 5, 4, 3, 2],
    what: 'The Pis take turns working on each piece of text. It’s slower, but any group of 2 to 8 Pis can split the work.',
  },
];

/** The cluster's own rule for who keeps serving when Pis drop out */
const Failover = () => {
  const [split, setSplit] = useState<Split>('slices');
  const { counts, what } = splits.find((s) => s.id === split)!;
  const [unplugged, setUnplugged] = useState<readonly number[]>([]);

  const alive = pis.filter((pi) => !unplugged.includes(pi));
  const size = unplugged.includes(LEADER)
    ? 0
    : (counts.find((count) => count <= alive.length) ?? 0);
  const serving = new Set(alive.slice(0, size));

  const toggle = (pi: number) =>
    setUnplugged((off) => (off.includes(pi) ? off.filter((p) => p !== pi) : [...off, pi]));

  const spare = alive.length - size;
  const status = !size
    ? unplugged.includes(LEADER)
      ? 'Pi 1 is offline. Without a lead Pi, all requests go to the cloud.'
      : 'Only Pi 1 is online. It can’t hold the model alone, so all requests go to the cloud.'
    : unplugged.length
      ? `${size} Pis each hold about 1/${size} of the model.${spare ? ` ${spare} ${spare === 1 ? 'Pi is on standby.' : 'Pis are on standby.'}` : ''}`
      : 'Each of the 8 Pis holds 1/8 of the model.';

  return (
    <div className="rounded-2xl bg-raised p-5 sm:p-6">
      <div role="group" aria-label="How the model is split" className="flex flex-wrap gap-1">
        {splits.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={split === id}
            onClick={() => setSplit(id)}
            className={cn(
              'min-h-10 rounded-full px-4 font-medium transition-colors',
              split === id ? 'bg-ink text-paper' : 'text-soft hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-[3.1em] max-w-[60ch] text-soft">{what}</p>

      <ul className="mt-4 grid grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8">
        {pis.map((pi) => {
          const off = unplugged.includes(pi);
          const share = serving.has(pi) ? 1 / size : 0;
          return (
            <li key={pi}>
              <button
                type="button"
                aria-pressed={!off}
                onClick={() => toggle(pi)}
                className={cn(
                  'relative flex h-32 w-full flex-col items-start overflow-clip rounded-lg border bg-paper p-2 text-left transition-colors hover:border-ink',
                  off ? 'border-dashed border-line' : 'border-line',
                )}
              >
                {/* How much of the model this Pi holds */}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 bg-mark/70 transition-[height] duration-700 ease-out-expo"
                  style={{ height: `${share * 100}%` }}
                />
                <span className={cn('relative block font-medium', off && 'text-soft')}>
                  Pi {pi}
                  <span className="sr-only">, plugged in,</span>
                </span>
                <span className="relative block text-[0.9rem] text-soft">
                  {off ? 'off' : share ? `1/${size}` : size ? 'spare' : 'idle'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p aria-live="polite">
          {unplugged.length ? status : `${status} Select a Pi to unplug it.`}
        </p>
        {unplugged.length > 0 && (
          <button
            type="button"
            onClick={() => setUnplugged([])}
            className="min-h-10 rounded-full bg-paper px-4 font-medium"
          >
            Reconnect all Pis
          </button>
        )}
      </div>
    </div>
  );
};

export default Failover;
