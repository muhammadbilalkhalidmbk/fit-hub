import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';

/**
 * Fades its content up the first time it scrolls into view.
 * `delay` (ms) staggers neighbouring blocks.
 */
export function Reveal({ as: Tag = 'div', delay = 0, className, children, ...props }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => !('IntersectionObserver' in window));

  useEffect(() => {
    if (visible) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        // Shown once it enters the screen, or if a fast scroll / jump already carried it past.
        if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) setVisible(true);
      },
      { rootMargin: '0px 0px -60px 0px', threshold: [0, 0.01] },
    );
    // Also catches blocks that were jumped over without ever being observed on screen.
    const onScroll = () => ref.current.getBoundingClientRect().top < window.innerHeight - 60 && setVisible(true);
    window.addEventListener('scroll', onScroll, { passive: true });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [visible]);

  return (
    <Tag ref={ref} data-visible={visible} className={clsx('reveal', className)} style={{ transitionDelay: `${delay}ms` }} {...props}>
      {children}
    </Tag>
  );
}
