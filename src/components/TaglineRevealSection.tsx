import { useEffect, useRef, useState } from 'react';

const TAGLINE_WORDS =
  'Great AI should stay fast, clear, and free for everyone who builds.'.split(' ');

export function TaglineRevealSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeCount, setActiveCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setReducedMotion(true);
      setActiveCount(TAGLINE_WORDS.length);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const startLine = vh * 0.85;
      const endLine = vh * 0.35;
      const rawProgress = (startLine - rect.top) / (startLine - endLine);
      const clamped = Math.max(0, Math.min(1, rawProgress));
      const nextCount = Math.round(clamped * TAGLINE_WORDS.length);

      setActiveCount((prev) => (nextCount > prev ? nextCount : nextCount));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Skybo core principle"
      className="py-24 px-6"
    >
      <div className="max-w-[680px] mx-auto text-center">
        <p className="heading-2 leading-tight">
          {TAGLINE_WORDS.map((word, index) => {
            const isActive = reducedMotion || index < activeCount;
            return (
              <span
                key={`${word}-${index}`}
                className={`tagline-word inline-block mr-3 ${
                  isActive ? 'is-active' : ''
                }`}
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
