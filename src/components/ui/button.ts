import { tv } from 'tailwind-variants';

/**
 * Actions used across the site. A class recipe rather than a component, so it works on <a>,
 * <Link> and <button> alike; extra classes go in `class` and win conflicts
 */
export const button = tv({
  base: 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 font-medium transition-colors',
  variants: {
    tone: {
      /** The primary action in a group */
      solid: 'bg-ink text-paper hover:bg-ink/85',
      quiet: 'bg-raised text-ink hover:bg-ink hover:text-paper',
    },
  },
  defaultVariants: { tone: 'quiet' },
});

/** Inline text links */
export const textLink =
  'underline decoration-line decoration-2 underline-offset-4 transition-colors hover:decoration-ink';
