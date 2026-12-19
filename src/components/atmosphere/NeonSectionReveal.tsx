import React, { useEffect, useRef, useState } from 'react';
import { useAtmosphere } from '../../context/AtmosphereContext';

interface NeonSectionRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Smooth GPU-only fade-in + slide-up section transition using IntersectionObserver.
 * Always guarantees visibility (respects prefers-reduced-motion and never blocks content).
 */
export function NeonSectionReveal({
  children,
  className = '',
  delayMs = 0,
}: NeonSectionRevealProps) {
  const { prefersReducedMotion } = useAtmosphere();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    if (prefersReducedMotion || visible) {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.05 }
    );

    observer.observe(node);

    // Failsafe so no section is ever stuck hidden on tall or fast-scrolled pages
    const fallbackTimer = window.setTimeout(() => setVisible(true), 1200);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [prefersReducedMotion, visible]);

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
        visible || prefersReducedMotion
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-5'
      } ${className}`}
      style={delayMs > 0 && !prefersReducedMotion ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
