import React, { useState } from 'react';
import {
  X,
  ShoppingCart,
  Trash2,
  ArrowRight,
  Sparkles,
  Tag,
  Truck,
  Check,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeCartItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    setMarketView,
    navigateToProduct,
  } = useMarketplace();

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  if (!isCartOpen) return null;

  const handleApplyCoupon = async (codeToUse?: string) => {
    const code = (codeToUse || couponInput).trim();
    if (!code) return;
    try {
      setCouponLoading(true);
      await applyCoupon(code);
      setCouponInput('');
    } finally {
      setCouponLoading(false);
    }
  };

  const freeShippingThreshold = 100;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - cart.subtotal);
  const freeShippingPercent = Math.min(100, Math.round((cart.subtotal / freeShippingThreshold) * 100));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-neutral-900 border-l border-neutral-800 text-neutral-100 flex flex-col shadow-2xl">
          {/* Header */}
          <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">Your Shopping Cart</h3>
                <p className="text-xs text-neutral-400">{cart.itemCount} items in cart</p>
              </div>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Meter */}
          <div className="px-5 py-3 bg-neutral-950 border-b border-neutral-800 text-xs">
            {remainingForFreeShipping > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-300 flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-blue-400" />
                    Add <strong className="text-white">${remainingForFreeShipping.toFixed(2)}</strong> more for FREE Shipping!
                  </span>
                  <span className="text-blue-400 font-bold">{freeShippingPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${freeShippingPercent}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                <Check className="w-4 h-4" />
                <span>You unlocked FREE Express Shipping!</span>
              </div>
            )}
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {cart.items.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-neutral-800 flex items-center justify-center mx-auto text-neutral-500">
                  <ShoppingCart className="w-7 h-7" />
                </div>
                <h4 className="font-bold text-sm text-white">Your cart is currently empty</h4>
                <p className="text-xs text-neutral-400 max-w-xs mx-auto">
                  Browse our catalog to find premium computing, audio, and fitness equipment.
                </p>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    setMarketView('catalog');
                  }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
                >
                  Explore Store Catalog
                </button>
              </div>
            ) : (
              cart.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 bg-neutral-950 border border-neutral-800/90 rounded-2xl flex gap-3 group"
                >
                  <img
                    src={item.image}
                    alt={item.productTitle}
                    onClick={() => {
                      setIsCartOpen(false);
                      navigateToProduct(item.productSlug);
                    }}
                    className="w-16 h-16 rounded-xl object-cover border border-neutral-800 cursor-pointer flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h4
                        onClick={() => {
                          setIsCartOpen(false);
                          navigateToProduct(item.productSlug);
                        }}
                        className="text-xs font-bold text-white hover:text-blue-400 cursor-pointer truncate"
                      >
                        {item.productTitle}
                      </h4>
                      {item.variantName && (
                        <p className="text-[11px] text-neutral-400 truncate">{item.variantName}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center border border-neutral-800 rounded-lg p-0.5 bg-neutral-900">
                        <button
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-neutral-400 hover:text-white text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-neutral-400 hover:text-white text-xs font-bold"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-extrabold text-white">
                          ${item.itemTotal.toFixed(2)}
                        </span>
                        <button
                          onClick={() => removeCartItem(item.id)}
                          className="text-neutral-500 hover:text-rose-400 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Order Summary */}
          {cart.items.length > 0 && (
            <div className="p-5 border-t border-neutral-800 bg-neutral-950/80 space-y-4">
              {/* Coupon Form */}
              <div>
                {cart.coupon ? (
                  <div className="p-2.5 bg-emerald-950/40 border border-emerald-800/50 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Code &ldquo;{cart.coupon.code}&rdquo; Applied</span>
                      <span className="text-white">(-${cart.coupon.discountAmount.toFixed(2)})</span>
                    </div>
                    <button
                      onClick={removeCoupon}
                      className="text-neutral-400 hover:text-white text-[11px] underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Promo code (e.g. WELCOME10)"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-800 rounded-xl text-white uppercase placeholder-neutral-500 outline-none focus:border-blue-500"
                      />
                      <button
                        onClick={() => handleApplyCoupon()}
                        disabled={couponLoading || !couponInput.trim()}
                        className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-750 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        Apply
                      </button>
                    </div>

                    {/* Quick Preset Coupons */}
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className="text-neutral-500">Popular:</span>
                      {['WELCOME10', 'SUMMER20', 'FREESHIP'].map((code) => (
                        <button
                          key={code}
                          onClick={() => handleApplyCoupon(code)}
                          className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-blue-400 hover:border-blue-500"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-neutral-400">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-white font-medium">${cart.subtotal.toFixed(2)}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400 font-medium">
                    <span>Discount</span>
                    <span>-${cart.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estimated Shipping</span>
                  <span className="text-white font-medium">
                    {cart.shippingFee === 0 ? 'FREE' : `$${cart.shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Tax (8.25%)</span>
                  <span className="text-white font-medium">${cart.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-neutral-800 text-sm font-extrabold text-white">
                  <span>Total</span>
                  <span className="text-base font-black text-white">${cart.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Checkout CTA */}
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  setMarketView('checkout');
                }}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
