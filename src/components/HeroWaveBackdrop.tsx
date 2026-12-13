import React from 'react';
import { ChevronDown } from 'lucide-react';

interface HeroWaveBackdropProps {
  lang: 'en' | 'it';
  onScrollDiscover: () => void;
}

export const HeroWaveBackdrop: React.FC<HeroWaveBackdropProps> = ({
  lang,
  onScrollDiscover,
}) => {
  const curvedCopy =
    lang === 'en'
      ? 'CONSERVE  ◆  IL NOSTRO TERRITORIO  ◆  DAL 1984'
      : 'CONSERVE  ◆  FATTE A MANO  ◆  TRADIZIONE';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center justify-end overflow-hidden z-[1]">
      {/* Organic deep burgundy arched hill shape + curved vermilion text along arch */}
      <div className="relative w-[112%] max-w-[1280px] min-w-[680px] translate-y-2">
        <svg
          viewBox="0 0 1200 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block select-none"
          aria-hidden="true"
        >
          <defs>
            {/* Path hugging the organic arch for curved display text */}
            <path
              id="agrimela-arch-text-path"
              d="M 110 400 C 220 140, 445 62, 600 62 C 765 62, 975 135, 1095 400"
            />
          </defs>

          {/* Deep burgundy organic hill silhouette */}
          <path
            d="M 96 420 C 168 250, 290 126, 468 74 C 542 52, 622 44, 688 76 C 824 142, 996 226, 1112 420 Z"
            fill="#6E0F19"
          />

          {/* Subtle darker inner shadow contour for depth */}
          <path
            d="M 155 420 C 235 280, 355 155, 520 105 C 600 82, 675 94, 760 142 C 880 208, 975 305, 1045 420 Z"
            fill="#620B15"
            opacity="0.55"
          />

          {/* Curved Vermilion Display Typography hugging the top contour */}
          <text
            fill="#D94126"
            fontFamily="'Playfair Display', Georgia, serif"
            fontWeight="600"
            fontSize="68"
            letterSpacing="6"
          >
            <textPath
              href="#agrimela-arch-text-path"
              startOffset="50%"
              textAnchor="middle"
            >
              {curvedCopy}
            </textPath>
          </text>
        </svg>

        {/* Bottom center SCROLL TO DISCOVER */}
        <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <button
            type="button"
            onClick={onScrollDiscover}
            className="group inline-flex items-center gap-1.5 px-4 py-2 text-[10px] font-semibold tracking-[0.22em] uppercase text-white/90 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-full"
          >
            <span>{lang === 'en' ? 'SCROLL TO DISCOVER' : 'SCORRI PER SCOPRIRE'}</span>
            <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-y-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
