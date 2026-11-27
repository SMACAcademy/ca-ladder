'use client';

import { useEffect } from 'react';

/**
 * The landing page's one script: each figure (`data-count`) counts up from 0 the first time it comes into view. With
 * reduced motion, without IntersectionObserver or before this runs, the figures simply show their value.
 */
export function WelcomeMotion() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const figures = [...document.querySelectorAll<HTMLElement>('[data-count]')];
    const frames: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          const el = entry.target as HTMLElement;
          const target = Number(el.dataset.count);
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / 1400);
            // Ease out: fast at first, settling on the value.
            el.textContent = Math.round(target * (1 - (1 - t) ** 3)).toLocaleString('en-IN');
            if (t < 1) frames.push(requestAnimationFrame(tick));
          };
          frames.push(requestAnimationFrame(tick));
        }
      },
      { threshold: 0.6 },
    );
    for (const el of figures) observer.observe(el);
    return () => {
      observer.disconnect();
      for (const id of frames) cancelAnimationFrame(id);
    };
  }, []);
  return null;
}
