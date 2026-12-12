import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';

const SRC = '/videos/hero-deadlift.mp4';
const CROSSFADE_SECONDS = 1.2;

/**
 * Background video that loops without a visible jump: two copies of the clip
 * take turns, and the next one fades in while the current one finishes.
 * With reduced motion it shows a still first frame instead of playing.
 */
export function HeroVideo({ paused, reducedMotion }) {
  const first = useRef(null);
  const second = useRef(null);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  // Shortly before the active clip ends, start the other one from the top.
  useEffect(() => {
    if (reducedMotion) return undefined;
    const videos = [first.current, second.current];
    const current = videos[active];
    const onTimeUpdate = () => {
      if (!current.duration || current.currentTime < current.duration - CROSSFADE_SECONDS) return;
      const next = videos[1 - active];
      next.currentTime = 0;
      next.play().catch(() => {});
      setActive(1 - active);
    };
    current.addEventListener('timeupdate', onTimeUpdate);
    return () => current.removeEventListener('timeupdate', onTimeUpdate);
  }, [active, reducedMotion]);

  // Pause / resume from the hero's control button.
  useEffect(() => {
    const videos = [first.current, second.current];
    if (paused) videos.forEach((video) => video.pause());
    else if (!reducedMotion) videos[active].play().catch(() => {});
  }, [paused, reducedMotion, active]);

  return (
    <div
      aria-hidden="true"
      className={clsx('absolute inset-0 -z-20 transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')}
    >
      {[first, second].map((ref, index) => (
        <video
          key={index}
          ref={ref}
          src={SRC}
          muted
          playsInline
          preload={index === 0 ? 'auto' : 'metadata'}
          autoPlay={index === 0 && !reducedMotion}
          onPlaying={index === 0 ? () => setReady(true) : undefined}
          onLoadedData={index === 0 && reducedMotion ? () => setReady(true) : undefined}
          className={clsx(
            'absolute inset-0 size-full object-cover object-[70%_center] transition-opacity ease-linear',
            active === index ? 'opacity-100' : 'opacity-0',
          )}
          style={{ transitionDuration: `${CROSSFADE_SECONDS}s` }}
        />
      ))}
    </div>
  );
}
