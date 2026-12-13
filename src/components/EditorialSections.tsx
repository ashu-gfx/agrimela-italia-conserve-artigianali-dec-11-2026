import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Check, Plus, ShoppingBag } from 'lucide-react';
import {
  EDITORIAL_IMAGES,
  PRODUCTS,
  type JarVariant,
  type Product,
  type ProductCategory,
} from '../data/products';
import { AgrimelaLogo } from './AgrimelaLogo';

gsap.registerPlugin(ScrollTrigger);

interface EditorialSectionsProps {
  lang: 'en' | 'it';
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, variant: JarVariant, qty: number) => void;
}

const HARVEST_CHAPTERS = [
  {
    id: 'may',
    monthEn: 'May — Piedmont Foothills',
    monthIt: 'Maggio — Colline Piemontesi',
    titleEn: 'Wild Fragole di Bosco',
    titleIt: 'Fragole di Bosco Biologiche',
    copyEn:
      'Picked before midday dew evaporates, highland strawberries are folded into hammered copper cauldrons within four hours of harvest so every berry keeps its ruby structure.',
    copyIt:
      'Raccolte prima che la rugiada evapori, le fragole di bosco vengono lavorate in pentole di rame entro quattro ore dalla raccolta.',
    img: EDITORIAL_IMAGES.orchardHarvest,
    productId: 'fragole',
  },
  {
    id: 'copper',
    monthEn: 'Small-Batch Kitchen',
    monthIt: 'Laboratorio Artigianale',
    titleEn: 'Open Copper Kettle Reduction',
    titleIt: 'Cottura Lenta in Rame',
    copyEn:
      'Never boiled under vacuum or thickened with artificial pectin. Just fruit, raw Sicilian cane sugar, fresh lemon juice, and patient stirring with olive wood paddles.',
    copyIt:
      'Nessuna pectina industriale: solo frutta intera, zucchero di canna grezzo, succo di limone fresco e cottura lenta a cielo aperto.',
    img: EDITORIAL_IMAGES.copperKettle,
    productId: 'cipolla-in-agrodolce',
  },
  {
    id: 'winter',
    monthEn: 'January — Catania Plain',
    monthIt: 'Gennaio — Piana di Catania',
    titleEn: 'Volcanic Citrus & Black Mulberries',
    titleIt: 'Agrumi e Gelsi dell’Etna',
    copyEn:
      'Mineral-rich volcanic soils around Mount Etna yield Tarocco blood oranges and deep indigo mulberries with bright natural acidity and lingering Mediterranean perfume.',
    copyIt:
      'I terreni vulcanici intorno all’Etna donano arance rosse Tarocco e gelsi neri dal profumo intenso e dalla naturale acidità.',
    img: EDITORIAL_IMAGES.citrusGrove,
    productId: 'gelsi-neri',
  },
];

export const EditorialSections: React.FC<EditorialSectionsProps> = ({
  lang,
  onSelectProduct,
  onAddToCart,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [coffretSelection, setCoffretSelection] = useState<string[]>([
    'fragole',
    'smeralda',
    'cipolla-in-agrodolce',
  ]);
  const [coffretAdded, setCoffretAdded] = useState(false);
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      el.querySelectorAll('.reveal-section').forEach((sec) => {
        gsap.fromTo(
          sec,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sec,
              start: 'top 84%',
              once: true,
            },
          },
        );
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const filteredProducts =
    activeCategory === 'all'
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.category === activeCategory);

  const currentChapter = HARVEST_CHAPTERS[activeChapterIdx];

  const handleToggleCoffretJar = (id: string) => {
    setCoffretSelection((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleAddCoffret = () => {
    coffretSelection.forEach((id) => {
      const prod = PRODUCTS.find((p) => p.id === id);
      if (prod) {
        const standard = prod.variants[1] ?? prod.variants[0];
        onAddToCart(prod, standard, 1);
      }
    });
    setCoffretAdded(true);
    window.setTimeout(() => setCoffretAdded(false), 1800);
  };

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const standard = product.variants[1] ?? product.variants[0];
    onAddToCart(product, standard, 1);
    setQuickAddedId(product.id);
    window.setTimeout(() => setQuickAddedId(null), 1400);
  };

  return (
    <div ref={rootRef} className="bg-[#FCFBFA] text-[#1A1615]">
      {/* Section 2: Orchard & Copper Kettle Story */}
      <section
        id="craft"
        className="reveal-section max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-28 border-t border-[#EAE2D8]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#D94126]">
                {lang === 'en' ? 'Dal Frutteto al Vasetto' : 'Dal Frutteto al Vasetto'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#1A1615] leading-[1.12] text-balance">
                {lang === 'en'
                  ? 'Small-batch Italian preserves crafted in open copper pans'
                  : 'Conserve italiane in piccoli lotti cotte in pentole di rame'}
              </h2>
              <p className="text-[15px] leading-relaxed text-[#4A3E38]">
                {lang === 'en'
                  ? 'Since 1984, Agrimela has partnered with family orchards from Piedmont to Mount Etna—capturing fleeting harvest peaks inside crystal-clear glass without synthetic pectins or concentrates.'
                  : 'Dal 1984 Agrimela collabora con frutteti familiari dal Piemonte all’Etna, racchiudendo la stagione migliore in vetro trasparente senza pectine artificiali.'}
              </p>
            </div>

            {/* Interactive Harvest Chapter Selector */}
            <div className="space-y-3 pt-4 border-t border-[#EAE2D8]">
              {HARVEST_CHAPTERS.map((ch, idx) => {
                const isActive = idx === activeChapterIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChapterIdx(idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#6E0F19] border-[#6E0F19] text-white'
                        : 'bg-white border-[#E6DDD3] hover:border-[#D94126] text-[#1A1615]'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-semibold tracking-[0.14em] uppercase ${
                        isActive ? 'text-[#F2CFC2]' : 'text-[#786860]'
                      }`}
                    >
                      0{idx + 1}. {lang === 'en' ? ch.monthEn : ch.monthIt}
                    </div>
                    <div className="font-display text-lg font-semibold mt-1">
                      {lang === 'en' ? ch.titleEn : ch.titleIt}
                    </div>
                    {isActive && (
                      <p className="text-xs leading-relaxed text-[#F7ECE8] mt-2">
                        {lang === 'en' ? ch.copyEn : ch.copyIt}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Editorial Photography */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="relative flex-1 min-h-[400px] lg:min-h-[560px] rounded-2xl overflow-hidden bg-[#ECE3D8] border border-[#E5DBD0]">
              <img
                src={currentChapter.img}
                alt={lang === 'en' ? currentChapter.titleEn : currentChapter.titleIt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white">
                <div>
                  <div className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#F5C5B5]">
                    {lang === 'en' ? currentChapter.monthEn : currentChapter.monthIt}
                  </div>
                  <div className="font-display text-2xl sm:text-3xl mt-1">
                    {lang === 'en' ? currentChapter.titleEn : currentChapter.titleIt}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const prod = PRODUCTS.find((p) => p.id === currentChapter.productId);
                    if (prod) onSelectProduct(prod);
                  }}
                  className="px-4 py-2 rounded-full bg-white text-[#1A1615] hover:bg-[#D94126] hover:text-white transition-colors text-xs font-semibold tracking-[0.1em] uppercase inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Inspect 3D Jar' : 'Esplora Vasetto'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Complete Artisanal Collection */}
      <section
        id="collection"
        className="reveal-section max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-24 border-t border-[#EAE2D8]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#D94126]">
              {lang === 'en' ? 'The Seasonal Pantry' : 'La Dispensa Stagionale'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A1615] text-balance">
              {lang === 'en'
                ? 'Six signature preserves, ready for 3D inspection'
                : 'Sei conserve d’autore, pronte per l’ispezione 3D'}
            </h2>
          </div>

          {/* Interactive Filter Bar (Functional buttons) */}
          <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-[#F2ECE3] border border-[#E6DDD3]">
            {(
              [
                { id: 'all', en: 'All Jars', it: 'Tutti' },
                { id: 'sweet', en: 'Sweet Preserves', it: 'Confetture' },
                { id: 'savory', en: 'Savory Reserves', it: 'Salate' },
                { id: 'citrus', en: 'Citrus', it: 'Agrumi' },
              ] as const
            ).map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#6E0F19] text-white'
                      : 'text-[#5A4842] hover:text-[#1A1615]'
                  }`}
                >
                  {lang === 'en' ? tab.en : tab.it}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Column Product Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => {
            const isAdded = quickAddedId === product.id;
            return (
              <article
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="group rounded-2xl bg-white border border-[#E8DFD5] overflow-hidden hover:border-[#D94126] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                {/* Illustrated Artisanal Jar Graphic Frame */}
                <div
                  className="relative h-64 flex items-center justify-center p-6 overflow-hidden"
                  style={{ backgroundColor: '#F6F1E9' }}
                >
                  {/* Soft colored halo */}
                  <div
                    className="w-40 h-40 rounded-full opacity-20 transition-transform duration-300 group-hover:scale-110"
                    style={{ backgroundColor: product.accentHex }}
                  />
                  {/* Minimalist CSS/SVG Jar Portrait matching 3D label */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-32 h-44 flex flex-col items-center transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-2deg]">
                      {/* Brushed silver lid */}
                      <div className="w-24 h-6 rounded-t-md bg-gradient-to-r from-[#C8CDD3] via-[#F2F4F7] to-[#B7BDC4] border border-black/15 shadow-sm z-10" />
                      {/* Glass jar body */}
                      <div
                        className="w-28 flex-1 rounded-b-2xl border border-black/10 relative overflow-hidden flex items-center justify-center shadow-md"
                        style={{
                          background: `linear-gradient(135deg, ${product.jarSecondaryColor}, ${product.jarBodyColor})`,
                        }}
                      >
                        {/* Label card */}
                        <div
                          className="w-full py-3.5 px-2 text-center shadow-sm"
                          style={{
                            backgroundColor: product.labelBgHex,
                            color: product.labelTextHex,
                          }}
                        >
                          <div className="text-[8px] font-semibold tracking-[0.18em] uppercase opacity-75">
                            AGRIMELA
                          </div>
                          <div className="font-display text-sm font-bold leading-tight mt-0.5 truncate">
                            {product.title}
                          </div>
                          <div className="text-[8px] tracking-wider opacity-75 mt-0.5">
                            300g
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <span className="absolute top-4 right-4 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#5A4842] group-hover:text-[#D94126] transition-colors inline-flex items-center gap-1">
                    <span>3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Clean Card Metadata (Zero-Pill Discipline) */}
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#6B5A52] flex items-center gap-2">
                      <span>
                        {lang === 'en' ? product.categoryLabel : product.categoryLabelIt}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{product.origin}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#1A1615] mt-1.5">
                      {product.title}
                    </h3>
                    <p className="text-sm text-[#4A3E38] mt-2 line-clamp-2 leading-relaxed">
                      {lang === 'en' ? product.description : product.descriptionIt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#EFE8DF] flex items-center justify-between gap-3">
                    <div>
                      <span className="text-lg font-semibold text-[#1A1615] tabular-nums">
                        €{product.basePrice.toFixed(2)}
                      </span>
                      <span className="text-xs text-[#6B5A52] ml-1.5">· 300g</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, product)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                        isAdded
                          ? 'bg-[#5B6E18] text-white'
                          : 'bg-[#F5F1EA] text-[#1A1615] hover:bg-[#D94126] hover:text-white'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'Added' : 'Aggiunto'}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'Quick Add' : 'Aggiungi'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 4: Tasting & Culinary Pairings */}
      <section
        id="pairings"
        className="reveal-section bg-[#6E0F19] text-[#FAF7F2] py-20 lg:py-28"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#F4B59E]">
                {lang === 'en' ? 'At the Italian Table' : 'A Tavola'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.12] text-balance">
                {lang === 'en'
                  ? 'Beyond breakfast: savory pairings for aged cheeses & roasted cuts'
                  : 'Oltre la colazione: abbinamenti per formaggi stagionati e carni'}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm leading-relaxed text-[#EAD7D0]">
              {lang === 'en'
                ? 'Our preserves are calibrated with balanced natural acidity so Cipolla in Agrodolce, Smeralda, and Fichi Neri shine beside Parmigiano Reggiano, burrata, and wood-fired bread.'
                : 'Le nostre conserve bilanciano dolcezza e acidità per esaltare Parmigiano Reggiano, burrata fresca e pane a lievitazione naturale.'}
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#4E0910]">
            <div className="aspect-[16/9] max-h-[520px] w-full overflow-hidden">
              <img
                src={EDITORIAL_IMAGES.tastingTable}
                alt="Agrimela tasting table with Parmigiano Reggiano, sourdough, and caramelized onions"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15">
              {[
                {
                  jar: 'Cipolla in Agrodolce',
                  pairEn: '36-Month Parmigiano Reggiano & Grilled Sourdough',
                  pairIt: 'Parmigiano Reggiano 36 Mesi & Pane Bruscato',
                  id: 'cipolla-in-agrodolce',
                },
                {
                  jar: 'SMERALDA',
                  pairEn: 'Fresh Pugliese Burrata & Roasted Fennel',
                  pairIt: 'Burrata Pugliese & Finocchi Arrostiti',
                  id: 'smeralda',
                },
                {
                  jar: 'FICHI NERI',
                  pairEn: 'Gorgonzola Dolce & Prosciutto di Parma',
                  pairIt: 'Gorgonzola Dolce & Prosciutto di Parma',
                  id: 'fichi-neri',
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#F4B59E]">
                      {item.jar}
                    </div>
                    <div className="font-display text-lg text-white mt-1.5">
                      {lang === 'en' ? item.pairEn : item.pairIt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const prod = PRODUCTS.find((p) => p.id === item.id);
                      if (prod) onSelectProduct(prod);
                    }}
                    className="self-start text-xs font-semibold text-[#F4B59E] hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    {lang === 'en' ? 'View Jar Details →' : 'Vedi Dettagli →'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Bespoke 3-Jar Gift Coffret Builder */}
      <section
        id="coffret"
        className="reveal-section max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-28"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E6DDD3] bg-[#F0E8DE] min-h-[380px]">
            <img
              src={EDITORIAL_IMAGES.giftCoffret}
              alt="Agrimela artisanal Italian pantry gift selection"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#D94126]">
                {lang === 'en' ? 'Curated Gift Box' : 'Cofanetto Regalo'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A1615] text-balance">
                {lang === 'en'
                  ? 'Compose your bespoke 3-jar Italian tasting coffret'
                  : 'Componi il tuo cofanetto degustazione da 3 vasetti'}
              </h2>
              <p className="text-sm text-[#4A3E38] leading-relaxed">
                {lang === 'en'
                  ? 'Select any three 300g preserves below to assemble a custom linen-wrapped gift coffret for your kitchen or host table.'
                  : 'Seleziona tre conserve da 300g qui sotto per creare il tuo cofanetto regalo avvolto in lino naturale.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PRODUCTS.map((jar) => {
                const selected = coffretSelection.includes(jar.id);
                return (
                  <button
                    key={jar.id}
                    type="button"
                    onClick={() => handleToggleCoffretJar(jar.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#6E0F19] bg-[#6E0F19] text-white'
                        : 'border-[#E5DBD0] bg-white hover:border-[#D94126] text-[#1A1615]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: selected ? '#FAF7F2' : jar.accentHex,
                        }}
                      />
                      <span className="text-[11px] tabular-nums opacity-80">
                        €{jar.basePrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="font-display text-sm font-semibold truncate">
                      {jar.title}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#EAE2D8] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#6B5A52]">
                  {coffretSelection.length} / 3 {lang === 'en' ? 'jars selected' : 'vasetti selezionati'}
                </div>
                <div className="text-2xl font-semibold text-[#1A1615] tabular-nums">
                  €
                  {coffretSelection
                    .reduce((sum, id) => {
                      const p = PRODUCTS.find((item) => item.id === id);
                      return sum + (p ? p.basePrice : 0);
                    }, 0)
                    .toFixed(2)}
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddCoffret}
                className="h-12 px-7 rounded-full bg-[#D94126] hover:bg-[#B8321A] text-white text-xs font-semibold tracking-[0.14em] uppercase transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {coffretAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Coffret Added' : 'Cofanetto Aggiunto'}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Add 3-Jar Coffret' : 'Aggiungi Cofanetto'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#F5F1EA] border-t border-[#E6DDD3] py-16">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-4 space-y-4">
            <AgrimelaLogo size="md" variant="dark" />
            <p className="text-xs text-[#5A4842] leading-relaxed max-w-xs">
              {lang === 'en'
                ? 'Artisanal Italian fruit preserves, marmalades, and savory reserves cooked slowly in small copper batches.'
                : 'Confetture extra, marmellate e conserve salate italiane cotte lentamente in piccoli lotti.'}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2 text-xs text-[#4A3E38]">
            <div className="font-semibold uppercase tracking-[0.14em] text-[#1A1615] mb-3">
              {lang === 'en' ? 'Origin & Atelier' : 'Origine e Laboratorio'}
            </div>
            <div>Via delle Conserve 18, Modena · Italia</div>
            <div>Harvest Orchards · Piemonte, Calabria & Sicilia</div>
            <div className="pt-2 text-[#6B5A52]">
              © {new Date().getFullYear()} Agrimela Italia S.r.l.
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <div className="font-semibold uppercase tracking-[0.14em] text-xs text-[#1A1615]">
              {lang === 'en' ? 'Harvest Dispatch' : 'Note di Raccolta'}
            </div>
            {newsletterSaved ? (
              <p className="text-xs text-[#5B6E18] font-medium">
                {lang === 'en'
                  ? 'Thank you — you will receive our seasonal harvest release notes.'
                  : 'Grazie — riceverai gli aggiornamenti sui raccolti stagionali.'}
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newsletterEmail.trim()) setNewsletterSaved(true);
                }}
                className="flex gap-2"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={lang === 'en' ? 'Email address' : 'Indirizzo email'}
                  className="flex-1 px-3.5 py-2 rounded-full bg-white border border-[#DFD5CA] text-xs text-[#1A1615] focus:outline-none focus:border-[#6E0F19]"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#6E0F19] hover:bg-[#520A12] text-white text-xs font-semibold tracking-wider uppercase cursor-pointer"
                >
                  {lang === 'en' ? 'Join' : 'Iscriviti'}
                </button>
              </form>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
