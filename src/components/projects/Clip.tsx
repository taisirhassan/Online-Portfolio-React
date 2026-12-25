import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ClipProps {
  /** Name shared by the video and its poster in public/projects */
  name: string;
  alt: string;
}

/** A short silent video that ends on the picture it starts from. It plays once by itself when it
    comes into view, then the button plays it again */
const Clip = ({ name, alt }: ClipProps) => {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let started = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Half of it has to be showing, so nobody scrolls in on the end of it
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) el.pause();
        else if (!started) {
          started = true;
          // Browsers can refuse to autoplay, on low battery for one; the button still works
          el.play().catch(() => setPlaying(false));
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  };
  const Icon = playing ? Pause : Play;

  return (
    <div className="relative size-full">
      <video
        ref={video}
        src={`/projects/${name}.mp4`}
        poster={`/projects/${name}.webp`}
        aria-label={alt}
        muted
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="size-full object-cover"
      />
      <button
        type="button"
        aria-label={playing ? 'Pause the video' : 'Play the video'}
        onClick={toggle}
        className="absolute bottom-3 left-3 grid size-11 place-items-center rounded-full bg-paper"
      >
        <Icon size={18} aria-hidden="true" />
      </button>
    </div>
  );
};

export default Clip;
