import React, { useState } from 'react';
import { X, Minus, Plus, Trash2, CheckCircle2, ShoppingBag } from 'lucide-react';
import type { JarVariant, Product } from '../data/products';

export interface CartItem {
  product: Product;
  variant: JarVariant;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  lang: 'en' | 'it';
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, weight: string, delta: number) => void;
  onRemoveItem: (productId: string, weight: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  lang,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [orderPlacedId, setOrderPlacedId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerCity, setCustomerCity] = useState('');

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.variant.price * item.quantity,
    0,
  );
  const freeShippingThreshold = 45;
  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const shippingFee = subtotal === 0 || remaining === 0 ? 0 : 6.5;
  const total = subtotal + shippingFee;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    const code = `AGR-${Math.floor(1040 + Math.random() * 8900)}`;
    setOrderPlacedId(code);
    onClearCart();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Shopping Bag' : 'Carrello'}
    >
      <div className="absolute inset-0" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-md bg-[#FCFBFA] h-full flex flex-col border-l border-[#E6DDD3] shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EAE2D8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#D94126]" />
            <h2 className="font-display text-xl font-semibold text-[#1A1615]">
              {lang === 'en' ? 'Your Pantry Bag' : 'Il Tuo Carrello'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setOrderPlacedId(null);
              onClose();
            }}
            aria-label="Close bag"
            className="w-9 h-9 rounded-full border border-[#E2D8CE] hover:border-[#6E0F19] flex items-center justify-center text-[#1A1615] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {!orderPlacedId && (
          <div className="px-6 py-3 bg-[#F5F1EA] border-b border-[#EAE2D8]">
            <div className="flex items-center justify-between text-xs text-[#4A3C36] mb-1.5">
              <span>
                {remaining === 0
                  ? lang === 'en'
                    ? 'Complimentary chilled courier shipping unlocked'
                    : 'Spedizione refrigerata gratuita sbloccata'
                  : lang === 'en'
                    ? `Add €${remaining.toFixed(2)} for complimentary shipping`
                    : `Aggiungi €${remaining.toFixed(2)} per spedizione gratuita`}
              </span>
              <span className="tabular-nums font-semibold">
                {Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E3D9CE] overflow-hidden">
              <div
                className="h-full bg-[#6E0F19] transition-all duration-300"
                style={{
                  width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {orderPlacedId ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#5B6E18] mx-auto" />
              <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D94126]">
                {orderPlacedId}
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#1A1615]">
                {lang === 'en'
                  ? 'Small-Batch Order Confirmed'
                  : 'Ordine Artigianale Confermato'}
              </h3>
              <p className="text-sm text-[#5A4842] leading-relaxed">
                {lang === 'en'
                  ? `Thank you${customerName ? `, ${customerName}` : ''}. Your jars are being hand-packed in Modena for courier dispatch${customerCity ? ` to ${customerCity}` : ''}.`
                  : `Grazie${customerName ? `, ${customerName}` : ''}. I tuoi vasetti sono in preparazione a Modena per la spedizione${customerCity ? ` verso ${customerCity}` : ''}.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setOrderPlacedId(null);
                  onClose();
                }}
                className="mt-4 px-6 py-2.5 rounded-full bg-[#6E0F19] text-white text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer"
              >
                {lang === 'en' ? 'Return to Store' : 'Torna al Negozio'}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-display text-xl text-[#1A1615]">
                {lang === 'en' ? 'Your pantry bag is empty' : 'Il carrello è vuoto'}
              </p>
              <p className="text-sm text-[#6B5A52]">
                {lang === 'en'
                  ? 'Select any jar in the 3D carousel or collection to begin tasting.'
                  : 'Seleziona un vasetto nella vetrina 3D o nella collezione per iniziare.'}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.product.id}-${item.variant.weight}`}
                className="p-4 rounded-xl bg-white border border-[#EAE2D8] flex items-start gap-3.5"
              >
                <div
                  className="w-12 h-14 rounded-lg shrink-0 flex flex-col items-center justify-center border border-black/10"
                  style={{ backgroundColor: item.product.labelBgHex }}
                >
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: item.product.accentHex }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#1A1615] truncate">
                        {item.product.title}
                      </h3>
                      <div className="text-xs text-[#6B5A52]">
                        {item.variant.weight} · €{item.variant.price.toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onRemoveItem(item.product.id, item.variant.weight)
                      }
                      aria-label="Remove item"
                      className="text-[#8E7D74] hover:text-[#D94126] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center rounded-full border border-[#E2D8CE] px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.product.id, item.variant.weight, -1)
                        }
                        aria-label="Decrease quantity"
                        className="w-6 h-6 rounded-full hover:bg-[#F5F1EA] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.product.id, item.variant.weight, 1)
                        }
                        aria-label="Increase quantity"
                        className="w-6 h-6 rounded-full hover:bg-[#F5F1EA] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-sm font-semibold text-[#1A1615] tabular-nums">
                      €{(item.variant.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Checkout Form */}
        {!orderPlacedId && items.length > 0 && (
          <form
            onSubmit={handleCheckout}
            className="px-6 py-5 bg-[#F5F1EA] border-t border-[#E6DDD3] space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={lang === 'en' ? 'Full Name' : 'Nome e Cognome'}
                className="px-3 py-2 rounded-lg bg-white border border-[#DFD5CA] text-xs text-[#1A1615] focus:outline-none focus:border-[#6E0F19]"
              />
              <input
                type="text"
                required
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                placeholder={lang === 'en' ? 'City / Postal Code' : 'Città / CAP'}
                className="px-3 py-2 rounded-lg bg-white border border-[#DFD5CA] text-xs text-[#1A1615] focus:outline-none focus:border-[#6E0F19]"
              />
            </div>

            <div className="space-y-1 text-xs pt-1">
              <div className="flex justify-between text-[#5A4842]">
                <span>{lang === 'en' ? 'Subtotal' : 'Subtotale'}</span>
                <span className="tabular-nums">€{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#5A4842]">
                <span>{lang === 'en' ? 'Courier Shipping' : 'Spedizione'}</span>
                <span className="tabular-nums">
                  {shippingFee === 0 ? 'FREE' : `€${shippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#1A1615] pt-1.5 border-t border-[#E2D8CE]">
                <span>{lang === 'en' ? 'Total' : 'Totale'}</span>
                <span className="tabular-nums">€{total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#6E0F19] hover:bg-[#520A12] text-white text-xs font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer"
            >
              {lang === 'en' ? 'Confirm Small-Batch Order' : 'Conferma Ordine'}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
};
