import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Utensils } from 'lucide-react';
import { PRODUCTS, type JarVariant, type Product } from '../data/products';
import type { CustomJarModel } from '../three/jarBuilder';
import { ProductViewer3D } from './ProductViewer3D';

interface ProductDetailViewProps {
  product: Product;
  lang: 'en' | 'it';
  customJarModel: CustomJarModel | null;
  onOpenGltfImport: () => void;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, variant: JarVariant, qty: number) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  lang,
  customJarModel,
  onOpenGltfImport,
  onBack,
  onSelectProduct,
  onAddToCart,
}) => {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(1); // default 300g
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const detailsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedVariantIdx(1);
    setQty(1);
    setAddedFeedback(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    if (detailsRef.current) {
      gsap.fromTo(
        detailsRef.current.querySelectorAll('.pdp-reveal'),
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: 'power3.out',
          delay: 0.15,
        },
      );
    }
  }, [product.id]);

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];

  const handleAdd = () => {
    onAddToCart(product, variant, qty);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <main className="min-h-screen bg-[#FCFBFA] pt-24 pb-20">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#EAE2D8]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#5A4842] hover:text-[#D94126] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'en' ? 'Back to 3D Showcase' : 'Torna alla Vetrina 3D'}</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#6B5A52]">
            <span>{lang === 'en' ? product.categoryLabel : product.categoryLabelIt}</span>
            <span aria-hidden="true">·</span>
            <span>{product.origin}</span>
          </div>
        </div>

        {/* 2-Column Split: 3D Viewer Left + Purchase Module Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-8 items-start">
          {/* Left: Interactive 360° 3D Jar */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <ProductViewer3D
              product={product}
              lang={lang}
              customJarModel={customJarModel}
              onOpenGltfImport={onOpenGltfImport}
            />
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div ref={detailsRef} className="lg:col-span-5 space-y-6">
            <div className="pdp-reveal space-y-2">
              <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D94126]">
                {product.italianSubtitle}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A1615] tracking-tight text-balance">
                {product.title}
              </h1>
              <p className="font-display italic text-lg text-[#5A4842]">
                {lang === 'en' ? product.tagline : product.taglineIt}
              </p>
            </div>

            <div className="pdp-reveal flex items-baseline justify-between py-4 border-y border-[#EAE2D8]">
              <div className="text-3xl font-semibold text-[#1A1615] tabular-nums">
                €{(variant.price * qty).toFixed(2)}
              </div>
              <div className="text-xs text-[#6B5A52] tabular-nums">
                €{variant.price.toFixed(2)} · {variant.weight} ({variant.servings})
              </div>
            </div>

            <p className="pdp-reveal text-[15px] leading-relaxed text-[#3A302C]">
              {lang === 'en' ? product.description : product.descriptionIt}
            </p>

            {/* Jar Weight Selector */}
            <div className="pdp-reveal space-y-2.5">
              <div className="text-xs font-semibold tracking-[0.1em] uppercase text-[#5A4842]">
                {lang === 'en' ? 'Select Jar Format' : 'Formato Vasetto'}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {product.variants.map((v, idx) => {
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={v.weight}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`py-3 px-3 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#6E0F19] bg-[#6E0F19] text-white'
                          : 'border-[#E2D8CE] bg-white text-[#1A1615] hover:border-[#6E0F19]'
                      }`}
                    >
                      <div className="text-sm font-semibold tabular-nums">{v.weight}</div>
                      <div
                        className={`text-xs tabular-nums mt-0.5 ${
                          active ? 'text-[#F4D8CE]' : 'text-[#6B5A52]'
                        }`}
                      >
                        €{v.price.toFixed(2)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Add to Bag */}
            <div className="pdp-reveal flex items-center gap-3 pt-1">
              <div className="inline-flex items-center h-12 rounded-full border border-[#DFD5CA] bg-white px-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 rounded-full hover:bg-[#F5F1EA] flex items-center justify-center text-[#1A1615] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(12, q + 1))}
                  aria-label="Increase quantity"
                  className="w-8 h-8 rounded-full hover:bg-[#F5F1EA] flex items-center justify-center text-[#1A1615] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 h-12 px-6 rounded-full bg-[#D94126] hover:bg-[#B8321A] text-white text-xs font-semibold tracking-[0.14em] uppercase transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Added to Bag' : 'Aggiunto al Carrello'}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Add to Bag' : 'Aggiungi al Carrello'}</span>
                  </>
                )}
              </button>
            </div>

            {/* Provenance Specifications */}
            <div className="pdp-reveal rounded-2xl bg-[#F5F1EA] p-5 space-y-3 border border-[#EAE1D6]">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[#786860] uppercase tracking-wider text-[10px] font-semibold">
                    {lang === 'en' ? 'Harvest Window' : 'Raccolta'}
                  </div>
                  <div className="text-[#1A1615] font-medium mt-0.5">
                    {product.harvestWindow}
                  </div>
                </div>
                <div>
                  <div className="text-[#786860] uppercase tracking-wider text-[10px] font-semibold">
                    {lang === 'en' ? 'Concentration' : 'Frutta Utilizzata'}
                  </div>
                  <div className="text-[#1A1615] font-medium mt-0.5 tabular-nums">
                    {product.fruitRatio}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E4DAD0] text-xs">
                <div className="text-[#786860] uppercase tracking-wider text-[10px] font-semibold mb-1">
                  {lang === 'en' ? 'Ingredients' : 'Ingredienti'}
                </div>
                <p className="text-[#3A302C] leading-relaxed">{product.ingredients}</p>
              </div>
            </div>

            {/* Tasting Pairings */}
            <div className="pdp-reveal space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.1em] uppercase text-[#5A4842]">
                <Utensils className="w-3.5 h-3.5 text-[#D94126]" />
                <span>{lang === 'en' ? 'Recommended Pairings' : 'Abbinamenti Consigliati'}</span>
              </div>
              <ul className="space-y-1.5 text-sm text-[#3A302C]">
                {product.pairings.map((pairing) => (
                  <li key={pairing} className="flex items-center gap-2.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: product.accentHex }}
                    />
                    <span>{pairing}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Switcher Across All 6 Jars */}
        <section className="mt-20 pt-10 border-t border-[#EAE2D8]">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-display text-2xl font-semibold text-[#1A1615]">
              {lang === 'en' ? 'Continue Exploring the Pantry' : 'Scopri le Altre Conserve'}
            </h2>
            <span className="text-xs text-[#6B5A52] tabular-nums">
              {PRODUCTS.length} {lang === 'en' ? 'small-batch jars' : 'vasetti artigianali'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {PRODUCTS.map((item) => {
              const isCurrent = item.id === product.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    isCurrent
                      ? 'border-[#6E0F19] bg-[#6E0F19] text-white'
                      : 'border-[#E6DDD3] bg-white hover:border-[#D94126] text-[#1A1615]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{
                        backgroundColor: isCurrent ? '#FAF7F2' : item.accentHex,
                      }}
                    />
                    <span
                      className={`text-[11px] tabular-nums ${
                        isCurrent ? 'text-[#F2CFC2]' : 'text-[#6B5A52]'
                      }`}
                    >
                      €{item.basePrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="font-display text-sm font-semibold truncate">
                    {item.title}
                  </div>
                  <div
                    className={`text-[11px] truncate mt-0.5 ${
                      isCurrent ? 'text-[#EAD7D0]' : 'text-[#6B5A52]'
                    }`}
                  >
                    {lang === 'en' ? item.categoryLabel : item.categoryLabelIt}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
