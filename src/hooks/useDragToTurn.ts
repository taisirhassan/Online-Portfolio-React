import { useRef, type MouseEvent, type PointerEvent } from 'react';

/** How far a pixel turns a model, in radians */
const TURN = 0.01;

/** Moving the pointer further than this, in pixels, is a drag and not a click */
const SLOP = 4;

interface DragToTurnOptions {
  /** Whether a drag can start */
  on: boolean;
  /** Whether fingers can drag it too, instead of only scrolling and tapping */
  touch?: boolean;
  turnBy: (radians: number) => void;
}

/** Turns a model by dragging sideways on the element that gets the handlers. For one that's a link
    too, `skipAfterDrag` keeps letting go of it from following the link */
export const useDragToTurn = ({ on, touch = true, turnBy }: DragToTurnOptions) => {
  // Where the pointer went down, where it was last, and whether it has gone far enough to be a drag
  const drag = useRef<{ from: [number, number]; x: number; far: boolean } | null>(null);

  const onPointerDown = (e: PointerEvent) => {
    drag.current = null;
    if (!on || e.button !== 0 || (!touch && e.pointerType === 'touch')) return;
    drag.current = { from: [e.clientX, e.clientY], x: e.clientX, far: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { from, x, far } = drag.current;
    const distance = Math.hypot(e.clientX - from[0], e.clientY - from[1]);
    drag.current = { from, x: e.clientX, far: far || distance > SLOP };
    turnBy((e.clientX - x) * TURN);
  };

  const onPointerCancel = () => {
    drag.current = null;
  };

  const skipAfterDrag = (e: MouseEvent) => {
    // Pressing Enter clicks too, without a pointer
    if (!drag.current?.far || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return { handlers: { onPointerDown, onPointerMove, onPointerCancel }, skipAfterDrag };
};
