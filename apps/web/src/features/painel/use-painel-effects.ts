import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Km count-up when the Painel opens: 0 → target in 1.3 s with a quartic ease-out. */
export function useCountUp(target: number, replayKey: number): number {
  const [value, setValue] = useState<number | null>(prefersReducedMotion() ? null : 0);
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(null);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const D = 1300;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / D);
      const e = 1 - Math.pow(1 - k, 4);
      setValue(k < 1 ? Math.round(targetRef.current * e) : null);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    const start = setTimeout(() => {
      setValue(0);
      raf = requestAnimationFrame(step);
    }, 250);
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
    };
  }, [replayKey]);

  return value ?? target;
}
