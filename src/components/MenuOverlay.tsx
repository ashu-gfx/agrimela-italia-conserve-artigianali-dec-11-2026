import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { X, ArrowUpRight } from 'lucide-react';
import { PRODUCTS, EDITORIAL_IMAGES, type Product } from '../data/products';
import { AgrimelaLogo } from './AgrimelaLogo';

interface MenuOverlayProps {
  isOpen: boolean;
  lang: 'en' | 'it';
  onClose: () => void;
  onNavigateSection: (sectionId: string) => void;
  onSelectProduct: (product: Product) => void;
}

export const MenuOverlay: React.FC<MenuOverlayProps> = ({
  isOpen,
  lang,
  onClose,
  onNavigateSection,
  onSelectProduct,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemsRef = useRef<HTMLDivElement | null>(null);
  const [hoveredJar, setHoveredJar] = useState<Product>(PRODUCTS[0]);

  useEffect(() => {
    const el = containerRef.current;
    const items = itemsRef.current;
    if (!el || !items) return;

    if (isOpen) {
      gsap.set(el, { display: 'flex' });
      gsap.fromTo(
        el,
        { opacity: 0, y: -24 },
        { opacity: 1, y: 0, duration: 0.38, ease: 'power3.out' },
      );
      gsap.fromTo(
        items.querySelectorAll('.menu-stagger'),
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.055,
          ease: 'power3.out',
          delay: 0.08,
        },
      );
    } else {
      gsap.to(el, {
        opacity: 0,
        y: -16,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: () => {
          gsap.set(el, { display: 'none' });
        },
      });
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sections = [
    {
      id: 'hero',
      num: '01',
      en: '3D Preserve Showcase',
      it: 'Vetrina 3D Conserve',
    },
    {
      id: 'craft',
      num: '02',
      en: 'Orchard & Copper Kettle',
      it: 'Frutteto e Cottura in Rame',
    },
    {
      id: 'collection',
      num: '03',
      en: 'Complete Collection',
      it: 'Collezione Completa',
    },
    {
      id: 'pairings',
      num: '04',
      en: 'Culinary Pairings',
      it: 'Abbinamenti Gourmet',
    },
    {
      id: 'coffret',
      num: '05',
      en: 'Bespoke Gift Coffrets',
      it: 'Cofanetti Regalo',
    },
  ];

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Site Navigation"
      className="fixed inset-0 z-50 hidden flex-col bg-[#590B14] text-[#FAF7F2] overflow-y-auto"
    >
      {/* Top Bar inside Menu */}
      <div className="max-w-[1440px] w-full mx-auto px-5 sm:px-8 h-20 flex items-center justify-between shrink-0 border-b border-white/10">
        <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#F2CFC2]">
          {lang === 'en' ? 'Modena & Sicilia · Est. 1984' : 'Modena & Sicilia · Dal 1984'}
        </span>

        <AgrimelaLogo variant="light" size="sm" />

        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-full border border-white/30 hover:bg-white hover:text-[#590B14] transition-colors inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase cursor-pointer"
        >
          <span>{lang === 'en' ? 'CLOSE' : 'CHIUDI'}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Content */}
      <div
        ref={itemsRef}
        className="max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-10 lg:py-14 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* Left Navigation Links */}
        <div className="lg:col-span-6 space-y-3">
          <p className="menu-stagger text-[11px] font-semibold tracking-[0.18em] uppercase text-[#F2CFC2] mb-4">
            {lang === 'en' ? 'Chapters' : 'Capitoli'}
          </p>
          <nav className="flex flex-col divide-y divide-white/10">
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onNavigateSection(s.id);
                  onClose();
                }}
                className="menu-stagger group py-4 flex items-baseline justify-between text-left cursor-pointer"
              >
                <div className="flex items-baseline gap-4">
                  <span className="text-xs font-medium tabular-nums text-[#E59B82]">
                    {s.num}.
                  </span>
                  <span className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#FAF7F2] group-hover:text-[#F5B08B] group-hover:translate-x-2 transition-all duration-200">
                    {lang === 'en' ? s.en : s.it}
                  </span>
                </div>
                <ArrowUpRight className="w-5 h-5 text-white/40 group-hover:text-[#F5B08B] transition-colors shrink-0" />
              </button>
            ))}
          </nav>
        </div>

        {/* Right: Quick 3D Jar Directory & Editorial Spotlight */}
        <div className="lg:col-span-6 lg:pl-8 space-y-8">
          <div className="menu-stagger">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#F2CFC2] mb-4">
              {lang === 'en' ? 'Inspect a Jar in 3D' : 'Esplora i Vasetti in 3D'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PRODUCTS.map((jar) => (
                <button
                  key={jar.id}
                  type="button"
                  onMouseEnter={() => setHoveredJar(jar)}
                  onClick={() => {
                    onSelectProduct(jar);
                    onClose();
                  }}
                  className="p-3.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/12 hover:border-white/35 transition-all text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="font-display text-base font-semibold text-white">
                      {jar.title}
                    </div>
                    <div className="text-xs text-[#E8CFC6]">
                      {lang === 'en' ? jar.tagline : jar.taglineIt}
                    </div>
                  </div>
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40"
                    style={{ backgroundColor: jar.accentHex }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="menu-stagger rounded-2xl overflow-hidden border border-white/15 bg-[#46070E] grid grid-cols-1 sm:grid-cols-5">
            <div className="sm:col-span-2 h-40 sm:h-auto">
              <img
                src={EDITORIAL_IMAGES.copperKettle}
                alt="Traditional copper kettle preserve making"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-3 p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F0A875]">
                  {hoveredJar.origin}
                </div>
                <div className="font-display text-xl text-white mt-1">
                  {hoveredJar.title}
                </div>
                <p className="text-xs text-[#EAD7D0] leading-relaxed mt-1.5 line-clamp-3">
                  {lang === 'en' ? hoveredJar.description : hoveredJar.descriptionIt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectProduct(hoveredJar);
                  onClose();
                }}
                className="self-start text-xs font-semibold text-white underline underline-offset-4 hover:text-[#F5B08B] cursor-pointer"
              >
                {lang === 'en' ? 'Inspect 3D Jar →' : 'Esplora Vasetto 3D →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
