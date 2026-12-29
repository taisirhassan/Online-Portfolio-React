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
  // Which pointer went down and where, where it was last, and whether it has gone far enough to be a
  // drag. Kept after it's let go, for the click that follows
  const drag = useRef<{
    pointer: number;
    from: [number, number];
    x: number;
    far: boolean;
  } | null>(null);

  const isDragging = (e: PointerEvent) =>
    drag.current !== null && e.currentTarget.hasPointerCapture(drag.current.pointer);

  const onPointerDown = (e: PointerEvent) => {
    // Another finger, say, while the first pointer is still down
    if (isDragging(e)) return;
    drag.current = null;
    if (!on || e.button !== 0 || (!touch && e.pointerType === 'touch')) return;
    drag.current = {
      pointer: e.pointerId,
      from: [e.clientX, e.clientY],
      x: e.clientX,
      far: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (drag.current?.pointer !== e.pointerId || !isDragging(e)) return;
    const { from, x, far } = drag.current;
    const distance = Math.hypot(e.clientX - from[0], e.clientY - from[1]);
    drag.current = { ...drag.current, x: e.clientX, far: far || distance > SLOP };
    turnBy((e.clientX - x) * TURN);
  };

  const onPointerCancel = (e: PointerEvent) => {
    if (drag.current?.pointer === e.pointerId) drag.current = null;
  };

  const skipAfterDrag = (e: MouseEvent) => {
    // Pressing Enter clicks too, without a pointer
    if (!drag.current?.far || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return { handlers: { onPointerDown, onPointerMove, onPointerCancel }, skipAfterDrag };
};
