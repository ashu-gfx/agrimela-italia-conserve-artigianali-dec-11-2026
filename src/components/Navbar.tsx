import React from 'react';
import { Globe, Search, ShoppingBag } from 'lucide-react';
import { AgrimelaLogo } from './AgrimelaLogo';

interface NavbarProps {
  lang: 'en' | 'it';
  onToggleLang: () => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  onGoHome: () => void;
  onQuickSearch: () => void;
  isScrolled: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  cartCount,
  onOpenCart,
  onOpenMenu,
  onGoHome,
  onQuickSearch,
  isScrolled,
}) => {
  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
        isScrolled
          ? 'bg-[#FCFBFA]/95 border-b border-[#E8E0D8]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Two circular terracotta outline controls matching the video */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={lang === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
            className="w-9 h-9 rounded-full border border-[#D94126]/65 bg-white text-[#D94126] hover:bg-[#D94126] hover:text-white transition-colors duration-200 flex items-center justify-center text-[11px] font-semibold tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94126]"
            title={lang === 'en' ? 'Language: EN (Click for IT)' : 'Lingua: IT (Clicca per EN)'}
          >
            <Globe className="w-3.5 h-3.5 mr-0.5 hidden sm:block" />
            <span className="uppercase">{lang}</span>
          </button>

          <button
            type="button"
            onClick={onQuickSearch}
            aria-label={lang === 'en' ? 'Browse Preserves' : 'Esplora Conserve'}
            className="w-9 h-9 rounded-full border border-[#D94126]/65 bg-white text-[#D94126] hover:bg-[#D94126] hover:text-white transition-colors duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94126]"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* Center: Agrimela Italia Crest Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D94126] rounded-md px-2 py-1"
          aria-label="Agrimela Italia Home"
        >
          <AgrimelaLogo size="sm" variant="dark" />
        </button>

        {/* Right: MENU pill + Shopping Bag button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            className="h-9 px-4 rounded-full border border-[#D94126]/70 bg-white text-[#1A1615] hover:border-[#D94126] hover:bg-[#FFF5F2] transition-colors duration-200 inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94126]"
          >
            <span>{lang === 'en' ? 'MENU' : 'MENÙ'}</span>
            <span className="flex flex-col gap-[3px] w-3.5" aria-hidden="true">
              <span className="h-[1.5px] w-full bg-[#D94126] rounded-full" />
              <span className="h-[1.5px] w-2.5 bg-[#D94126] rounded-full ml-auto" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={lang === 'en' ? 'Open Shopping Bag' : 'Apri Carrello'}
            className="relative w-9 h-9 rounded-full bg-[#D94126] text-white hover:bg-[#B8321A] transition-colors duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94126]"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6E0F19] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center border border-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
