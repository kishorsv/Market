import React, { useState } from 'react';
import {
  ShieldCheck,
  Truck,
  CreditCard,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
  Package,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';

export const CheckoutView: React.FC = () => {
  const {
    cart,
    user,
    setMarketView,
    navigateToOrder,
    refreshCart,
    showToast,
  } = useMarketplace();

  const [step, setStep] = useState<'shipping' | 'delivery' | 'payment' | 'review'>('shipping');
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || 'Alex Rivera',
    addressLine1: '742 Evergreen Terrace',
    addressLine2: 'Suite 402',
    city: 'San Francisco',
    state: 'CA',
    postalCode: '94107',
    country: 'United States',
    phone: '+1 (415) 890-1234',
  });

  const [deliveryMethod, setDeliveryMethod] = useState<'STANDARD' | 'EXPRESS' | 'NEXT_DAY'>('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'DIGITAL_WALLET'>('CARD');

  // Payment Form Fields
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '4242 •••• •••• 4242',
    cardHolder: user?.name || 'Alex Rivera',
    expiry: '08/28',
    cvc: '382',
  });

  if (cart.items.length === 0) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center mx-auto text-neutral-400">
          <Package className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Your cart is empty</h2>
        <p className="text-xs text-neutral-400">Add items to your cart before proceeding to checkout.</p>
        <button
          onClick={() => setMarketView('catalog')}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold"
        >
          Explore Catalog
        </button>
      </div>
    );
  }

  // Delivery Fee
  let shippingFee = cart.shippingFee;
  if (deliveryMethod === 'EXPRESS') shippingFee = 15.0;
  if (deliveryMethod === 'NEXT_DAY') shippingFee = 25.0;
  const grandTotal = Number((cart.subtotal - cart.discountAmount + shippingFee + cart.taxAmount).toFixed(2));

  const handlePlaceOrder = async () => {
    try {
      setSubmitting(true);
      const res = await marketApi.createOrder({
        shippingAddress,
        deliveryMethod,
        paymentMethod,
      });

      await refreshCart();
      showToast(`Order #${res.order.orderNumber} placed successfully!`, 'success');
      navigateToOrder(res.order.id);
    } catch (err: any) {
      showToast(err.message || 'Payment or order placement failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      {/* Header & Steps Indicator */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight mb-2">Secure Checkout</h1>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <Lock className="w-3.5 h-3.5" />
            <span>256-Bit SSL Encrypted Payment</span>
          </div>
          <span className="text-neutral-600">•</span>
          <span className="text-neutral-400">PCI-DSS Level 1 Compliant</span>
        </div>
      </div>

      {/* Checkout Progress Stepper */}
      <div className="grid grid-cols-4 gap-2 bg-neutral-900 border border-neutral-800 p-2 rounded-2xl text-xs">
        {[
          { key: 'shipping', label: '1. Shipping Address' },
          { key: 'delivery', label: '2. Delivery Speed' },
          { key: 'payment', label: '3. Payment Method' },
          { key: 'review', label: '4. Order Review' },
        ].map((s, idx) => {
          const isCurrent = step === s.key;
          const isPast =
            (step === 'delivery' && idx === 0) ||
            (step === 'payment' && idx < 2) ||
            (step === 'review' && idx < 3);

          return (
            <button
              key={s.key}
              onClick={() => isPast && setStep(s.key as any)}
              className={`py-2 px-3 rounded-xl font-medium text-center transition-colors truncate ${
                isCurrent
                  ? 'bg-blue-600 text-white font-bold shadow-sm'
                  : isPast
                  ? 'text-emerald-400 hover:bg-neutral-800'
                  : 'text-neutral-500 cursor-not-allowed'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Main Checkout Area: Step Form (Left 8 cols) + Sticky Summary (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* STEP 1: Shipping Address */}
          {step === 'shipping' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <h3 className="font-bold text-base text-white">Shipping Address</h3>
                <button
                  type="button"
                  onClick={() =>
                    setShippingAddress({
                      fullName: 'Alex Rivera',
                      addressLine1: '742 Evergreen Terrace',
                      addressLine2: 'Suite 402',
                      city: 'San Francisco',
                      state: 'CA',
                      postalCode: '94107',
                      country: 'United States',
                      phone: '+1 (415) 890-1234',
                    })
                  }
                  className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                >
                  Use Demo Address
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Full Name</label>
                  <input
                    type="text"
                    value={shippingAddress.fullName}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, fullName: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                    placeholder="Recipient's legal name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Street Address</label>
                  <input
                    type="text"
                    value={shippingAddress.addressLine1}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, addressLine1: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                    placeholder="House number and street name"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-300 font-semibold mb-1">Apartment, Suite (Optional)</label>
                    <input
                      type="text"
                      value={shippingAddress.addressLine2 || ''}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, addressLine2: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                      placeholder="Apt, Suite, Unit"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-300 font-semibold mb-1">City</label>
                    <input
                      type="text"
                      value={shippingAddress.city}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-neutral-300 font-semibold mb-1">State / Province</label>
                    <input
                      type="text"
                      value={shippingAddress.state}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-300 font-semibold mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={shippingAddress.postalCode}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, postalCode: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-300 font-semibold mb-1">Country</label>
                    <input
                      type="text"
                      value={shippingAddress.country}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={shippingAddress.phone}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                    placeholder="For courier delivery notifications"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep('delivery')}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg"
                >
                  Continue to Delivery Speed
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Delivery Speed */}
          {step === 'delivery' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="pb-3 border-b border-neutral-800">
                <h3 className="font-bold text-base text-white">Choose Delivery Speed</h3>
                <p className="text-xs text-neutral-400">All shipments include tracking & signature confirmation</p>
              </div>

              <div className="space-y-3">
                <label
                  onClick={() => setDeliveryMethod('STANDARD')}
                  className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    deliveryMethod === 'STANDARD'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Truck className="w-5 h-5 text-blue-400" />
                    <div>
                      <h4 className="font-bold text-xs text-white">USPS Ground Advantage (4-5 Business Days)</h4>
                      <p className="text-[11px] text-neutral-400">Reliable insured standard ground fulfillment</p>
                    </div>
                  </div>
                  <span className="font-bold text-xs">
                    {cart.subtotal >= 100 ? 'FREE' : '$9.99'}
                  </span>
                </label>

                <label
                  onClick={() => setDeliveryMethod('EXPRESS')}
                  className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    deliveryMethod === 'EXPRESS'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Truck className="w-5 h-5 text-indigo-400" />
                    <div>
                      <h4 className="font-bold text-xs text-white">UPS 2nd Day Air (2 Business Days)</h4>
                      <p className="text-[11px] text-neutral-400">Fast expedited air transit</p>
                    </div>
                  </div>
                  <span className="font-bold text-xs">$15.00</span>
                </label>

                <label
                  onClick={() => setDeliveryMethod('NEXT_DAY')}
                  className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    deliveryMethod === 'NEXT_DAY'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Truck className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h4 className="font-bold text-xs text-white">FedEx Priority Overnight (Next Morning Delivery)</h4>
                      <p className="text-[11px] text-neutral-400">Highest priority delivery slot guaranteed</p>
                    </div>
                  </div>
                  <span className="font-bold text-xs">$25.00</span>
                </label>
              </div>

              <div className="pt-4 border-t border-neutral-800 flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep('shipping')}
                  className="text-xs text-neutral-400 hover:text-white flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep('payment')}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg"
                >
                  Continue to Payment
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Payment Method */}
          {step === 'payment' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="pb-3 border-b border-neutral-800">
                <h3 className="font-bold text-base text-white">Payment Details</h3>
                <p className="text-xs text-neutral-400">Simulated PCI secure gateway integration</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CARD')}
                  className={`p-3 rounded-2xl border flex items-center gap-2.5 text-xs font-semibold transition-all ${
                    paymentMethod === 'CARD'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-blue-400" />
                  Credit / Debit Card
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('DIGITAL_WALLET')}
                  className={`p-3 rounded-2xl border flex items-center gap-2.5 text-xs font-semibold transition-all ${
                    paymentMethod === 'DIGITAL_WALLET'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  Apple Pay / Google Pay
                </button>
              </div>

              {paymentMethod === 'CARD' ? (
                <div className="p-5 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-3.5 text-xs">
                  <div>
                    <label className="block text-neutral-400 mb-1">Card Number</label>
                    <input
                      type="text"
                      value={cardDetails.cardNumber}
                      onChange={(e) => setCardDetails({ ...cardDetails, cardNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-400 mb-1">Cardholder Name</label>
                    <input
                      type="text"
                      value={cardDetails.cardHolder}
                      onChange={(e) => setCardDetails({ ...cardDetails, cardHolder: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-400 mb-1">Expiration (MM/YY)</label>
                      <input
                        type="text"
                        value={cardDetails.expiry}
                        onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-400 mb-1">CVC / Security Code</label>
                      <input
                        type="password"
                        maxLength={4}
                        value={cardDetails.cvc}
                        onChange={(e) => setCardDetails({ ...cardDetails, cvc: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 bg-neutral-950 border border-neutral-800 rounded-2xl text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Digital Wallet Ready</h4>
                  <p className="text-xs text-neutral-400 max-w-xs mx-auto">
                    One-touch biometric authorization enabled. Your default card will be charged on final review.
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-neutral-800 flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep('delivery')}
                  className="text-xs text-neutral-400 hover:text-white flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep('review')}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg"
                >
                  Review Order Summary
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Order Review & Place Order */}
          {step === 'review' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="pb-3 border-b border-neutral-800">
                <h3 className="font-bold text-base text-white">Final Review & Confirmation</h3>
                <p className="text-xs text-neutral-400">Please review shipping and payment details before authorizing charge.</p>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-neutral-300 uppercase tracking-wider text-[11px]">
                      Shipping To
                    </span>
                    <button
                      onClick={() => setStep('shipping')}
                      className="text-blue-400 hover:underline text-[11px]"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-white">{shippingAddress.fullName}</p>
                  <p className="text-neutral-400">{shippingAddress.addressLine1}</p>
                  {shippingAddress.addressLine2 && <p className="text-neutral-400">{shippingAddress.addressLine2}</p>}
                  <p className="text-neutral-400">
                    {shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}
                  </p>
                  <p className="text-neutral-500 mt-1">{shippingAddress.phone}</p>
                </div>

                <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-neutral-300 uppercase tracking-wider text-[11px]">
                      Payment & Delivery
                    </span>
                    <button
                      onClick={() => setStep('payment')}
                      className="text-blue-400 hover:underline text-[11px]"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-white">
                    {paymentMethod === 'CARD' ? `Card ending in ${cardDetails.cardNumber.slice(-4)}` : 'Digital Wallet'}
                  </p>
                  <p className="text-neutral-400 mt-1">
                    Speed:{' '}
                    <strong className="text-neutral-200">
                      {deliveryMethod === 'NEXT_DAY'
                        ? 'Next-Day Priority'
                        : deliveryMethod === 'EXPRESS'
                        ? 'UPS 2nd Day Air'
                        : 'Standard Ground'}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Items Snapshot */}
              <div className="space-y-2">
                <h5 className="font-semibold text-xs text-neutral-300">Items in this shipment:</h5>
                <div className="space-y-2">
                  {cart.items.map((it) => (
                    <div
                      key={it.id}
                      className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img src={it.image} alt="" className="w-10 h-10 rounded-lg object-cover bg-neutral-900 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{it.productTitle}</p>
                          <p className="text-[11px] text-neutral-400">Qty: {it.quantity}</p>
                        </div>
                      </div>
                      <span className="font-bold text-white">${it.itemTotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-800 flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep('payment')}
                  className="text-xs text-neutral-400 hover:text-white flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={submitting}
                  className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xl shadow-emerald-600/30 flex items-center gap-2 disabled:opacity-50 transition-all"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Processing Payment...' : `Authorize & Place Order ($${grandTotal.toFixed(2)})`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Order Summary (5 cols) */}
        <div className="lg:col-span-5 bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-5 sticky top-24">
          <div className="pb-3 border-b border-neutral-800 flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">Order Summary</h3>
            <span className="text-xs text-neutral-400">{cart.itemCount} items</span>
          </div>

          {/* Items Mini-list */}
          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 text-xs">
                <img src={item.image} alt="" className="w-12 h-12 object-cover rounded-xl bg-neutral-950 border border-neutral-800 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white truncate">{item.productTitle}</p>
                  <p className="text-[11px] text-neutral-400">Qty: {item.quantity}</p>
                </div>
                <span className="font-bold text-white">${item.itemTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Pricing Breakdown */}
          <div className="space-y-2 text-xs text-neutral-400 pt-3 border-t border-neutral-800">
            <div className="flex justify-between">
              <span>Items Subtotal</span>
              <span className="text-white font-medium">${cart.subtotal.toFixed(2)}</span>
            </div>

            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400 font-medium">
                <span>Coupon Savings ({cart.coupon?.code})</span>
                <span>-${cart.discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span>Shipping Fee ({deliveryMethod})</span>
              <span className="text-white font-medium">
                {shippingFee === 0 ? 'FREE' : `$${shippingFee.toFixed(2)}`}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Estimated Sales Tax (8.25%)</span>
              <span className="text-white font-medium">${cart.taxAmount.toFixed(2)}</span>
            </div>

            <div className="flex justify-between pt-3 border-t border-neutral-800 text-sm font-extrabold text-white">
              <span>Order Total</span>
              <span className="text-lg font-black text-white">${grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-xl text-[11px] text-neutral-400 space-y-1">
            <p className="flex items-center gap-1 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" /> 30-Day Money-Back Guarantee
            </p>
            <p>Every purchase is backed by comprehensive buyer protection and express replacements.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
