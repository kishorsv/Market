import React, { useState, useEffect } from 'react';
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  RotateCcw,
  XCircle,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';
import { Order } from '../../types/marketplace';

export const OrdersView: React.FC = () => {
  const { navigateToOrder, setMarketView, user } = useMarketplace();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const data = await marketApi.getOrders();
        setOrders(data);
      } catch (err) {
        console.error('Failed to load orders:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'ALL') return true;
    return o.orderStatus === statusFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-md">
            <CheckCircle className="w-3 h-3" /> Delivered
          </span>
        );
      case 'SHIPPED':
      case 'OUT_FOR_DELIVERY':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400 bg-blue-950/60 border border-blue-800/50 px-2 py-0.5 rounded-md">
            <Truck className="w-3 h-3" /> In Transit
          </span>
        );
      case 'PROCESSING':
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-md">
            <Clock className="w-3 h-3" /> Processing Order
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-950/60 border border-rose-800/50 px-2 py-0.5 rounded-md">
            <XCircle className="w-3 h-3" /> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-400 bg-purple-950/60 border border-purple-800/50 px-2 py-0.5 rounded-md">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Your Order History</h1>
          <p className="text-xs text-neutral-400">Track shipments, download invoices, and manage returns</p>
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {['ALL', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-xl font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600 text-white font-bold shadow-sm'
                  : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-neutral-900 border border-neutral-800 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-neutral-800 flex items-center justify-center mx-auto text-neutral-400">
            <Package className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white">No orders found</h3>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto">
            You haven&apos;t placed any orders matching this status filter yet.
          </p>
          <button
            onClick={() => setMarketView('catalog')}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((ord) => (
            <div
              key={ord.id}
              onClick={() => navigateToOrder(ord.id)}
              className="group p-5 sm:p-6 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-3xl cursor-pointer transition-all hover:shadow-lg shadow-sm space-y-4"
            >
              {/* Order Meta Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800/80 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-white text-sm tracking-wide">
                    {ord.orderNumber}
                  </span>
                  <span className="text-neutral-500">•</span>
                  <span className="text-neutral-400">
                    {new Date(ord.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {getStatusBadge(ord.orderStatus)}
                  <span className="font-extrabold text-white text-sm">
                    ${ord.totalAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Items Preview */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 overflow-x-auto">
                  {ord.items.map((it) => (
                    <div key={it.id} className="relative w-14 h-14 rounded-xl overflow-hidden bg-neutral-950 border border-neutral-800 flex-shrink-0">
                      <img src={it.image} alt={it.title} className="w-full h-full object-cover" />
                      {it.quantity > 1 && (
                        <span className="absolute bottom-0 right-0 bg-neutral-900 text-white font-bold text-[9px] px-1 rounded-tl">
                          x{it.quantity}
                        </span>
                      )}
                    </div>
                  ))}
                  <div className="text-xs text-neutral-400 pl-2">
                    <p className="font-medium text-white line-clamp-1">
                      {ord.items[0]?.title} {ord.items.length > 1 && `+ ${ord.items.length - 1} more`}
                    </p>
                    {ord.carrier && ord.trackingNumber && (
                      <p className="text-[11px] text-blue-400 mt-0.5">
                        {ord.carrier} • {ord.trackingNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 group-hover:text-blue-300">
                  <span>View Details & Timeline</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
