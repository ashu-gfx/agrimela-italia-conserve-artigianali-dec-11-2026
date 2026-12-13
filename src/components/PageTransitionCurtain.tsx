import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { AgrimelaLogo } from './AgrimelaLogo';

interface PageTransitionCurtainProps {
  transitionKey: number;
  label?: string;
}

export const PageTransitionCurtain: React.FC<PageTransitionCurtainProps> = ({
  transitionKey,
  label,
}) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const overlay = overlayRef.current;
    const logo = logoRef.current;
    if (!overlay || !logo) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const tl = gsap.timeline();
    tl.set(overlay, {
      display: 'flex',
      yPercent: 100,
    })
      .set(logo, { opacity: 0, y: 16 })
      .to(overlay, {
        yPercent: 0,
        duration: 0.42,
        ease: 'power3.inOut',
      })
      .to(
        logo,
        {
          opacity: 1,
          y: 0,
          duration: 0.25,
          ease: 'power2.out',
        },
        '-=0.18',
      )
      .to(logo, {
        opacity: 0,
        y: -14,
        duration: 0.22,
        ease: 'power2.in',
        delay: 0.08,
      })
      .to(
        overlay,
        {
          yPercent: -100,
          duration: 0.48,
          ease: 'power3.inOut',
        },
        '-=0.1',
      )
      .set(overlay, { display: 'none' });

    return () => {
      tl.kill();
    };
  }, [transitionKey]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 hidden flex-col items-center justify-center bg-[#6E0F19] text-[#FAF7F2] pointer-events-none"
    >
      <div ref={logoRef} className="flex flex-col items-center gap-3">
        <AgrimelaLogo variant="light" size="lg" />
        {label && (
          <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#F4D8CE]">
            {label}
          </p>
        )}
      </div>
    </div>
  );
};
