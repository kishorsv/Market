import React, { useState, useEffect } from 'react';
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  ArrowLeft,
  Printer,
  XCircle,
  RotateCcw,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';
import { Order } from '../../types/marketplace';

export const OrderDetailView: React.FC = () => {
  const { selectedOrderId, setMarketView, showToast, user } = useMarketplace();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [returning, setReturning] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [showReturnModal, setShowReturnModal] = useState(false);

  useEffect(() => {
    if (!selectedOrderId) return;
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const data = await marketApi.getOrder(selectedOrderId);
        setOrder(data);
      } catch (err: any) {
        showToast(err.message || 'Failed to load order', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [selectedOrderId, showToast]);

  if (loading || !order) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs text-neutral-400">Loading order tracking & invoice details...</p>
      </div>
    );
  }

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      setCancelling(true);
      const res = await marketApi.cancelOrder(order.id, 'Customer requested cancellation.');
      setOrder(res.order);
      showToast('Order successfully cancelled', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleRequestReturn = async () => {
    if (!returnReason.trim()) {
      showToast('Please specify a return reason', 'error');
      return;
    }
    try {
      setReturning(true);
      const res = await marketApi.returnOrder(order.id, returnReason);
      setOrder(res.order);
      setShowReturnModal(false);
      showToast('Return request submitted. Prepaid label generated.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Return request failed', 'error');
    } finally {
      setReturning(false);
    }
  };

  // Tracking Stages:
  // 1: PAID / CONFIRMED
  // 2: PROCESSING
  // 3: SHIPPED
  // 4: OUT_FOR_DELIVERY
  // 5: DELIVERED
  const statusRankMap: Record<string, number> = {
    PENDING: 0,
    PAID: 1,
    CONFIRMED: 1,
    PROCESSING: 2,
    SHIPPED: 3,
    OUT_FOR_DELIVERY: 4,
    DELIVERED: 5,
    CANCELLED: -1,
    REFUND_REQUESTED: -2,
    REFUNDED: -3,
  };

  const currentRank = statusRankMap[order.orderStatus] || 1;
  const isCancelled = order.orderStatus === 'CANCELLED';

  const trackingSteps = [
    { rank: 1, label: 'Order Confirmed', desc: 'Payment verified & order captured' },
    { rank: 2, label: 'Processing', desc: 'Merchant packing and preparing shipment' },
    { rank: 3, label: 'Shipped', desc: 'Handed off to carrier & tracking active' },
    { rank: 4, label: 'Out for Delivery', desc: 'Courier on local delivery route' },
    { rank: 5, label: 'Delivered', desc: 'Package safely delivered to recipient' },
  ];

  return (
    <div className="space-y-8 pb-16 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMarketView('orders')}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white tracking-tight">
                Order {order.orderNumber}
              </h1>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-md">
                {order.orderStatus}
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Invoice
          </button>

          {/* Action buttons */}
          {['PAID', 'CONFIRMED', 'PENDING'].includes(order.orderStatus) && (
            <button
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="px-3.5 py-2 rounded-xl bg-rose-600/20 border border-rose-500/30 hover:bg-rose-600/30 text-rose-400 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel Order
            </button>
          )}

          {['DELIVERED'].includes(order.orderStatus) && (
            <button
              onClick={() => setShowReturnModal(true)}
              className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Request Return
            </button>
          )}
        </div>
      </div>

      {/* Tracking Box */}
      {!isCancelled && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-800">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-400" />
                Shipment Tracking & Transit Status
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Carrier: <strong className="text-white">{order.carrier || 'USPS Ground'}</strong> • Tracking: <strong className="text-blue-400">{order.trackingNumber}</strong>
              </p>
            </div>
            {order.estimatedDelivery && (
              <div className="text-right">
                <span className="text-[11px] text-neutral-400">Estimated Delivery</span>
                <p className="font-bold text-xs text-emerald-400">{order.estimatedDelivery}</p>
              </div>
            )}
          </div>

          {/* 5-Step Visual Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
            {trackingSteps.map((st) => {
              const isDone = currentRank >= st.rank;
              const isCurrent = currentRank === st.rank;

              return (
                <div
                  key={st.rank}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-blue-600/20 border-blue-500 shadow-lg shadow-blue-500/10'
                      : isDone
                      ? 'bg-neutral-950 border-emerald-900/40 text-neutral-300'
                      : 'bg-neutral-950/60 border-neutral-850 text-neutral-600'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isCurrent
                          ? 'bg-blue-500 text-white animate-pulse'
                          : isDone
                          ? 'bg-emerald-500 text-white'
                          : 'bg-neutral-800 text-neutral-500'
                      }`}
                    >
                      {isDone ? '✓' : st.rank}
                    </div>
                    <h5
                      className={`font-bold text-xs truncate ${
                        isCurrent ? 'text-blue-400' : isDone ? 'text-white' : 'text-neutral-500'
                      }`}
                    >
                      {st.label}
                    </h5>
                  </div>
                  <p className="text-[10px] text-neutral-400 leading-snug">{st.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Items & Fulfillment Breakdown */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
        <h3 className="font-bold text-sm text-white pb-3 border-b border-neutral-800">
          Purchased Items ({order.items.length})
        </h3>

        <div className="space-y-3">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="p-4 bg-neutral-950 border border-neutral-800/90 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-14 h-14 object-cover rounded-xl bg-neutral-900 border border-neutral-800 flex-shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-white text-sm line-clamp-1">{item.title}</h4>
                  {item.variantName && (
                    <p className="text-[11px] text-neutral-400">{item.variantName}</p>
                  )}
                  {item.sellerName && (
                    <p className="text-[11px] text-neutral-500 mt-0.5">Sold by {item.sellerName}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-6 text-right">
                <div>
                  <span className="text-neutral-400 text-[11px]">Unit Price</span>
                  <p className="font-medium text-white">${item.price.toFixed(2)}</p>
                </div>
                <div>
                  <span className="text-neutral-400 text-[11px]">Qty</span>
                  <p className="font-medium text-white">{item.quantity}</p>
                </div>
                <div>
                  <span className="text-neutral-400 text-[11px]">Subtotal</span>
                  <p className="font-bold text-white text-sm">${item.totalPrice.toFixed(2)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Financial Breakdown & Address Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-neutral-800 text-xs">
          {/* Shipping Address */}
          <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-1">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
              Shipping Destination
            </span>
            <p className="font-bold text-white">{order.shippingAddress.fullName}</p>
            <p className="text-neutral-400">{order.shippingAddress.addressLine1}</p>
            {order.shippingAddress.addressLine2 && (
              <p className="text-neutral-400">{order.shippingAddress.addressLine2}</p>
            )}
            <p className="text-neutral-400">
              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </p>
            <p className="text-neutral-500">{order.shippingAddress.phone}</p>
          </div>

          {/* Payment & Charges */}
          <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-2">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
              Payment Summary
            </span>
            <div className="flex justify-between text-neutral-400">
              <span>Items Subtotal</span>
              <span className="text-white">${order.subtotal.toFixed(2)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span>-${order.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-400">
              <span>Shipping Fee</span>
              <span className="text-white">
                {order.shippingFee === 0 ? 'FREE' : `$${order.shippingFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-neutral-400">
              <span>Taxes</span>
              <span className="text-white">${order.taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-neutral-800 font-bold text-white text-sm">
              <span>Total Paid</span>
              <span className="text-emerald-400">${order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Return Request Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-base text-white">Request Item Return</h3>
            <p className="text-xs text-neutral-400">
              Under our 30-Day Money-Back policy, prepaid return shipping is provided at no extra cost.
            </p>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Reason for Return</label>
              <textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="e.g. Size incompatible, changed preference, defective item..."
                rows={3}
                className="w-full p-3 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowReturnModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestReturn}
                disabled={returning}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md"
              >
                {returning ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
