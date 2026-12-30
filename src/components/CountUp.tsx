import { useEffect, useRef, useState } from 'react';
import { motionOK } from '../lib/motion';

/**
 * A number that counts up once when it scrolls into view. Server-rendered with its final value, so it is right
 * without JavaScript and for search engines. ms is how long the counting takes.
 */
export function CountUp({ to, from = 0, ms = 1600 }: { to: number; from?: number; ms?: number }) {
  const [shown, setShown] = useState(to);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !motionOK()) return;
    const box = element.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return; // already on screen: keep the final value

    setShown(from);
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const startedAt = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / ms);
        const eased = 1 - Math.pow(1 - progress, 3); // fast at first, slowing down towards the final value
        setShown(Math.round(from + (to - from) * eased));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [to, from, ms]);
  return <span ref={ref}>{shown}</span>;
}
