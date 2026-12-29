import { useEffect, useRef, useState } from 'react';

import { sameView, type View } from './chip.ts';
import type { Progress } from './worker.ts';

const startWorker = () => {
  try {
    return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
};

/** Has a worker draw a view. `drawing` is what there is of it so far */
export const useChip = (view: View) => {
  const worker = useRef<Worker>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const started = startWorker();
    if (!started) return queueMicrotask(() => setFailed(true));
    started.addEventListener('message', (event: MessageEvent<Progress>) => {
      setProgress(event.data);
    });
    // It didn't download, say
    started.addEventListener('error', () => setFailed(true));
    worker.current = started;
    return () => started.terminate();
  }, []);
  useEffect(() => worker.current?.postMessage(view), [view]);

  // What the worker sent last may still be of the view before
  const drawing = progress && sameView(progress.view, view) ? progress : null;
  return { drawing, failed };
};
