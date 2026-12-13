import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PRODUCTS, type JarVariant, type Product } from './data/products';
import type { CustomJarModel } from './three/jarBuilder';
import { Navbar } from './components/Navbar';
import { HeroCarousel3D } from './components/HeroCarousel3D';
import { EditorialSections } from './components/EditorialSections';
import { ProductDetailView } from './components/ProductDetailView';
import { MenuOverlay } from './components/MenuOverlay';
import { CartDrawer, type CartItem } from './components/CartDrawer';
import { PageTransitionCurtain } from './components/PageTransitionCurtain';
import { GltfImportModal } from './components/GltfImportModal';

gsap.registerPlugin(ScrollTrigger);

const CART_STORAGE_KEY = 'agrimela_cart_v1';

export default function App() {
  const [lang, setLang] = useState<'en' | 'it'>('en');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [gltfModalOpen, setGltfModalOpen] = useState(false);
  const [customJarModel, setCustomJarModel] = useState<CustomJarModel | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const [transitionLabel, setTransitionLabel] = useState<string | undefined>(undefined);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Array<{
        productId: string;
        weight: string;
        quantity: number;
      }>;
      return parsed
        .map((entry) => {
          const product = PRODUCTS.find((p) => p.id === entry.productId);
          if (!product) return null;
          const variant =
            product.variants.find((v) => v.weight === entry.weight) ||
            product.variants[0];
          return { product, variant, quantity: entry.quantity };
        })
        .filter((x): x is CartItem => x !== null);
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const compact = cartItems.map((i) => ({
        productId: i.product.id,
        weight: i.variant.weight,
        quantity: i.quantity,
      }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore quota errors
    }
  }, [cartItems]);

  // Lenis Smooth Scrolling synced with GSAP ScrollTrigger
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 40 || selectedProduct !== null);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [selectedProduct]);

  const navigateWithCurtain = (label: string, action: () => void) => {
    setTransitionLabel(label);
    setTransitionKey((k) => k + 1);
    window.setTimeout(() => {
      action();
      ScrollTrigger.refresh();
    }, 390);
  };

  const handleSelectProduct = (product: Product) => {
    navigateWithCurtain(product.title, () => {
      setSelectedProduct(product);
    });
  };

  const handleGoHome = () => {
    if (selectedProduct) {
      navigateWithCurtain('AGRIMELA', () => {
        setSelectedProduct(null);
        window.scrollTo({ top: 0 });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigateSection = (sectionId: string) => {
    const scrollTarget = () => {
      if (sectionId === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    if (selectedProduct) {
      navigateWithCurtain('AGRIMELA', () => {
        setSelectedProduct(null);
        window.setTimeout(scrollTarget, 80);
      });
    } else {
      scrollTarget();
    }
  };

  const handleAddToCart = (product: Product, variant: JarVariant, qty: number) => {
    setCartItems((prev) => {
      const existing = prev.find(
        (i) => i.product.id === product.id && i.variant.weight === variant.weight,
      );
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id && i.variant.weight === variant.weight
            ? { ...i, quantity: i.quantity + qty }
            : i,
        );
      }
      return [...prev, { product, variant, quantity: qty }];
    });
  };

  const handleUpdateQty = (productId: string, weight: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) =>
          i.product.id === productId && i.variant.weight === weight
            ? { ...i, quantity: i.quantity + delta }
            : i,
        )
        .filter((i) => i.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, weight: string) => {
    setCartItems((prev) =>
      prev.filter(
        (i) => !(i.product.id === productId && i.variant.weight === weight),
      ),
    );
  };

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FCFBFA] text-[#1A1615]">
      <Navbar
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'it' : 'en'))}
        cartCount={totalCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
        onGoHome={handleGoHome}
        onQuickSearch={() => handleNavigateSection('collection')}
        isScrolled={isScrolled}
      />

      {selectedProduct ? (
        <ProductDetailView
          product={selectedProduct}
          lang={lang}
          customJarModel={customJarModel}
          onOpenGltfImport={() => setGltfModalOpen(true)}
          onBack={handleGoHome}
          onSelectProduct={handleSelectProduct}
          onAddToCart={handleAddToCart}
        />
      ) : (
        <>
          <HeroCarousel3D
            lang={lang}
            customJarModel={customJarModel}
            onApplyCustomModel={(model) => setCustomJarModel(model)}
            onOpenGltfImport={() => setGltfModalOpen(true)}
            onSelectProduct={handleSelectProduct}
            onScrollDiscover={() => handleNavigateSection('craft')}
          />
          <EditorialSections
            lang={lang}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
          />
        </>
      )}

      <MenuOverlay
        isOpen={menuOpen}
        lang={lang}
        onClose={() => setMenuOpen(false)}
        onNavigateSection={handleNavigateSection}
        onSelectProduct={handleSelectProduct}
      />

      <CartDrawer
        isOpen={cartOpen}
        lang={lang}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
      />

      <GltfImportModal
        isOpen={gltfModalOpen}
        lang={lang}
        currentModel={customJarModel}
        defaultTargetId={selectedProduct?.id}
        onClose={() => setGltfModalOpen(false)}
        onApplyModel={(model) => setCustomJarModel(model)}
        onResetDefault={() => setCustomJarModel(null)}
      />

      <PageTransitionCurtain
        transitionKey={transitionKey}
        label={transitionLabel}
      />
    </div>
  );
}
