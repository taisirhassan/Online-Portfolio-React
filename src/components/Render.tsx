import type { ModelName } from '#/data/experiences.ts';

interface RenderProps {
  model: ModelName;
  /** Leave empty when nearby text already says what it shows */
  alt?: string;
  /** Rendered width, as an <img sizes> value */
  sizes: string;
  className?: string;
  /** Load straight away, for renders above the fold */
  eager?: boolean;
}

/** A Blender still. Every still shares one camera, so their ground lines sit at the same height */
const Render = ({ model, alt = '', sizes, className, eager = false }: RenderProps) => (
  <img
    src={`/renders/${model}.webp`}
    srcSet={`/renders/${model}-480.webp 480w, /renders/${model}.webp 960w`}
    sizes={sizes}
    alt={alt}
    width={960}
    height={960}
    loading={eager ? 'eager' : 'lazy'}
    fetchPriority={eager ? 'high' : 'auto'}
    decoding="async"
    draggable={false}
    className={className}
  />
);

export default Render;
