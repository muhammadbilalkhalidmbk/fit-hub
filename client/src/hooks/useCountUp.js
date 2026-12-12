import { useEffect, useState } from 'react';

/** Animates from 0 to `target` (ease-out). Returns the target straight away when animation is off. */
export function useCountUp(target, { duration = 1600, enabled = true } = {}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled || !Number.isFinite(target)) return undefined;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, enabled]);

  return enabled ? value : target;
}
