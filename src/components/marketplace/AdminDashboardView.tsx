import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  DollarSign,
  Users,
  Package,
  TrendingUp,
  Tag,
  CheckCircle,
  Truck,
  RotateCcw,
  RefreshCw,
  Plus,
  Radio,
  Sliders,
  Store,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';
import { Order } from '../../types/marketplace';

export const AdminDashboardView: React.FC = () => {
  const { showToast, realTimeEvents } = useMarketplace();

  const [metrics, setMetrics] = useState({
    grossMarketplaceVolume: 184590.25,
    platformCommission: 18459.02,
    totalUsers: 1420,
    activeVendors: 48,
    totalOrders: 682,
    pendingFulfillments: 12,
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'coupons' | 'events'>('overview');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // New Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    minSpend: 50,
    usageLimit: 500,
  });

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const data = await marketApi.getOrders();
      setOrders(data);
      const gmv = data.reduce((acc, o) => acc + o.totalAmount, 0) + 150000;
      setMetrics((prev) => ({
        ...prev,
        grossMarketplaceVolume: gmv,
        platformCommission: gmv * 0.1,
        totalOrders: data.length + 550,
      }));
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleUpdateOrderStatus = async (orderId: number, newStatus: string) => {
    try {
      await marketApi.updateOrderStatus(String(orderId), newStatus, 'ADMIN-CTRL');
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus: newStatus } : o))
      );
      showToast(`Order #${orderId} marked as ${newStatus}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await marketApi.createCoupon(newCoupon);
      showToast(`Coupon ${newCoupon.code} created & deployed platform-wide!`, 'success');
      setNewCoupon({
        code: '',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        minSpend: 50,
        usageLimit: 500,
      });
    } catch (err: any) {
      showToast(err.message || 'Failed to create coupon', 'error');
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-purple-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Executive Admin Command Center</h1>
            <span className="text-xs font-bold text-purple-400 bg-purple-950/60 border border-purple-800/50 px-2 py-0.5 rounded-md">
              Super Admin RBAC
            </span>
          </div>
          <p className="text-xs text-neutral-400">
            Platform governance, financial velocity, merchant oversight, and real-time event telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadAdminData}
            className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
            title="Refresh Metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-600/20 text-emerald-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Gross Marketplace GMV</span>
            <h3 className="text-xl font-black text-white">
              ${metrics.grossMarketplaceVolume.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </h3>
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-blue-600/20 text-blue-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Platform Fee Revenue (10%)</span>
            <h3 className="text-xl font-black text-blue-400">
              ${metrics.platformCommission.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </h3>
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-purple-600/20 text-purple-400 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Registered Buyers</span>
            <h3 className="text-xl font-black text-white">{metrics.totalUsers}</h3>
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-amber-600/20 text-amber-400 rounded-xl">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Active Verified Merchants</span>
            <h3 className="text-xl font-black text-white">{metrics.activeVendors}</h3>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-800 pb-3 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'overview'
              ? 'bg-neutral-800 text-white shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Orders Moderation
        </button>
        <button
          onClick={() => setActiveTab('coupons')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'coupons'
              ? 'bg-neutral-800 text-white shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Promotion Codes & Discounts
        </button>
        <button
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'events'
              ? 'bg-neutral-800 text-white shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
          Live Event Stream ({realTimeEvents.length})
        </button>
      </div>

      {/* Tab Content: Orders Moderation */}
      {activeTab === 'overview' && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <h3 className="font-bold text-sm text-white">Platform Orders Directory ({orders.length})</h3>
            <p className="text-xs text-neutral-400">Directly override fulfillment status or test transit workflows</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
                <tr>
                  <th className="pb-3 font-semibold">Order ID</th>
                  <th className="pb-3 font-semibold">Recipient</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Current Status</th>
                  <th className="pb-3 font-semibold text-right">Quick Transition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-850">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-neutral-850/50 transition-colors">
                    <td className="py-3.5 pr-3 font-mono font-bold text-white">{ord.orderNumber}</td>
                    <td className="py-3.5 pr-3 text-neutral-300">
                      {ord.shippingAddress?.fullName || 'Alex Rivera'}
                    </td>
                    <td className="py-3.5 pr-3 font-bold text-white">${ord.totalAmount.toFixed(2)}</td>
                    <td className="py-3.5 pr-3">
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded">
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {ord.orderStatus !== 'SHIPPED' && ord.orderStatus !== 'DELIVERED' && (
                          <button
                            onClick={() => handleUpdateOrderStatus(ord.id, 'SHIPPED')}
                            className="px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white text-[10px] font-semibold transition-colors"
                          >
                            Ship Order
                          </button>
                        )}
                        {ord.orderStatus !== 'DELIVERED' && (
                          <button
                            onClick={() => handleUpdateOrderStatus(ord.id, 'DELIVERED')}
                            className="px-2 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[10px] font-semibold transition-colors"
                          >
                            Mark Delivered
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Coupons */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-white pb-3 border-b border-neutral-800 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-400" />
              Create Promotional Code
            </h3>

            <form onSubmit={handleCreateCoupon} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-neutral-300 font-semibold mb-1">Coupon Code</label>
                <input
                  type="text"
                  required
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. FLASH50, CYBERWEEK"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white uppercase outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Type</label>
                  <select
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Dollar ($)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Value</label>
                  <input
                    type="number"
                    required
                    value={newCoupon.discountValue}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1">Minimum Spend ($)</label>
                <input
                  type="number"
                  value={newCoupon.minSpend}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minSpend: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-md transition-all mt-2"
              >
                Deploy Coupon Code
              </button>
            </form>
          </div>

          <div className="md:col-span-7 bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-white pb-3 border-b border-neutral-800">
              Active Pre-configured Coupons
            </h3>

            <div className="space-y-3">
              {[
                { code: 'WELCOME10', type: 'PERCENTAGE', val: 10, min: 0, desc: '10% off entire order for all new registered buyers' },
                { code: 'SUMMER20', type: 'PERCENTAGE', val: 20, min: 100, desc: '20% discount on orders exceeding $100' },
                { code: 'FREESHIP', type: 'FIXED_AMOUNT', val: 15, min: 50, desc: '$15 shipping rebate subsidy' },
              ].map((c) => (
                <div key={c.code} className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-white text-sm bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                        {c.code}
                      </span>
                      <span className="text-emerald-400 font-bold">
                        {c.type === 'PERCENTAGE' ? `${c.val}% OFF` : `$${c.val} OFF`}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400">{c.desc}</p>
                  </div>
                  <span className="text-[10px] text-neutral-500 font-medium">Min spend: ${c.min}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Real-time Live Event Stream */}
      {activeTab === 'events' && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" />
                Live Server-Sent Events (SSE) Audit Log
              </h3>
              <p className="text-xs text-neutral-400">
                Connected to endpoint <code className="text-blue-400">/api/realtime/events</code>
              </p>
            </div>
            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Stream Active
            </span>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto font-mono text-[11px]">
            {realTimeEvents.length === 0 ? (
              <div className="py-8 text-center text-neutral-500">
                Waiting for platform events (place an order or update stock to see events stream)...
              </div>
            ) : (
              realTimeEvents.map((evt, idx) => (
                <div key={idx} className="p-2.5 bg-neutral-950 border border-neutral-800/80 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-blue-400 font-bold">[{evt.type}]</span>
                    <span className="text-neutral-300">{JSON.stringify(evt.payload || evt.data || {})}</span>
                  </div>
                  <span className="text-neutral-600 text-[10px]">
                    {new Date(evt.timestamp || Date.now()).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
