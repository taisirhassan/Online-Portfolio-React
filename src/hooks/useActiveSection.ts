import { useEffect, useState } from 'react';

const sectionInView = (ids: readonly string[], line: number) => {
  const { scrollY, innerHeight } = window;
  // The last section can be too short to reach the reading line, so the end of the page counts
  const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  if (atEnd) return ids.at(-1) ?? null;
  return (
    ids.findLast((id) => {
      const el = document.getElementById(id);
      return el !== null && el.getBoundingClientRect().top <= innerHeight * line;
    }) ?? null
  );
};

/**
 * Scroll-spy: the id of the last element whose top has passed `line`, a share of the viewport's
 * height, or null above the first one. Elements are looked up on every scroll, so it doesn't
 * matter if they mount later. `ids` should be a stable (module-level) array
 */
export const useActiveSection = (
  ids: readonly string[],
  { enabled = true, line = 0.45 }: { enabled?: boolean; line?: number } = {},
) => {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const update = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        setActive(sectionInView(ids, line));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // Heights in dvh settle a frame after the resize event
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, [ids, line, enabled]);

  return enabled ? active : null;
};
