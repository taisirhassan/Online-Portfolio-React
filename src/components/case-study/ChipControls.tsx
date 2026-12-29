import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  House,
  Minus,
  Palette,
  Plus,
  type LucideIcon,
} from 'lucide-react';
import { cn } from 'tailwind-variants';

import { FORMATS, homeView, move, sameView, withFormat, type View } from '#/mandelbrot/chip.ts';

/** The chip moves this many points at a time */
const PAN = 16;

/** The chip's eight input switches, grouped by what they do. Palette is handled on its own */
const switches: { label: string; icon: LucideIcon; next: (view: View) => View }[][] = [
  [
    { label: 'Zoom in 2×', icon: Plus, next: (view) => move(view, 0, 0, 1) },
    { label: 'Zoom out 2×', icon: Minus, next: (view) => move(view, 0, 0, -1) },
  ],
  [
    { label: 'Pan left', icon: ArrowLeft, next: (view) => move(view, -PAN, 0) },
    { label: 'Pan right', icon: ArrowRight, next: (view) => move(view, PAN, 0) },
    { label: 'Pan up', icon: ArrowUp, next: (view) => move(view, 0, -PAN) },
    { label: 'Pan down', icon: ArrowDown, next: (view) => move(view, 0, PAN) },
  ],
  [{ label: 'Reset view', icon: House, next: (view) => homeView(view.fraction) }],
];

interface SwitchProps {
  label: string;
  icon: LucideIcon;
  /** There's nowhere further to go. It stays focusable, so holding a key down doesn't lose its place */
  stuck?: boolean;
  onPress: () => void;
}

const Switch = ({ label, icon: Icon, stuck = false, onPress }: SwitchProps) => (
  <button
    type="button"
    aria-label={label}
    aria-disabled={stuck}
    onClick={onPress}
    className={cn(
      'grid size-9 place-items-center rounded-full transition-colors sm:size-10',
      stuck ? 'cursor-default text-soft/50' : 'hover:bg-ink hover:text-paper',
    )}
  >
    <Icon size={17} aria-hidden="true" />
  </button>
);

interface ChipControlsProps {
  view: View;
  /** Goes to another view, worked out from the latest one */
  go: (next: (view: View) => View) => void;
  onNextPalette: () => void;
}

/** The chip's switches, and the number format it's built with */
const ChipControls = ({ view, go, onNextPalette }: ChipControlsProps) => (
  <>
    <div role="group" aria-label="Chip controls" className="flex flex-wrap gap-2">
      {switches.map((group, i) => (
        <div key={group[0]!.label} className="flex rounded-full bg-paper">
          {group.map(({ label, icon, next }) => (
            <Switch
              key={label}
              label={label}
              icon={icon}
              stuck={sameView(next(view), view)}
              onPress={() => go(next)}
            />
          ))}
          {i === switches.length - 1 && (
            <Switch label="Next colour palette" icon={Palette} onPress={onNextPalette} />
          )}
        </div>
      ))}
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span id="number-format">Precision</span>
      <div
        role="group"
        aria-labelledby="number-format"
        className="flex rounded-full bg-paper p-0.5"
      >
        {FORMATS.map((fraction) => (
          <button
            key={fraction}
            type="button"
            aria-pressed={view.fraction === fraction}
            onClick={() => go((v) => withFormat(v, fraction))}
            className={cn(
              'min-h-9 rounded-full px-3 font-medium transition-colors',
              view.fraction === fraction ? 'bg-ink text-paper' : 'text-soft hover:text-ink',
            )}
          >
            {fraction + 3} bits
          </button>
        ))}
      </div>
    </div>
  </>
);

export default ChipControls;
