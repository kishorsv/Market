import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  TrendingUp,
  TrendingDown,
  Layers,
  Calendar,
  DollarSign,
  BarChart3,
  RefreshCw,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Activity,
  Zap,
  Grid,
  BookOpen,
  PieChart,
} from 'lucide-react';
import { FuturesContract } from '../../../lib/market-data/types';
import { useApp } from '../../context/AppContext';

interface FuturesHeatmapItem {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  basis: number;
  oiChangePct: number;
  buildup: 'Long Buildup' | 'Short Buildup' | 'Short Covering' | 'Long Unwinding';
}

const FUTURES_HEATMAP_DATA: FuturesHeatmapItem[] = [
  { symbol: 'NIFTY-FUT', name: 'Nifty 50 Index', price: 25420.50, changePct: 0.65, basis: 48.20, oiChangePct: 4.8, buildup: 'Long Buildup' },
  { symbol: 'BANKNIFTY-FUT', name: 'Bank Nifty', price: 54180.20, changePct: -0.22, basis: 92.50, oiChangePct: 2.1, buildup: 'Short Buildup' },
  { symbol: 'RELIANCE-FUT', name: 'Reliance Industries', price: 3012.80, changePct: 1.15, basis: 12.30, oiChangePct: 6.4, buildup: 'Long Buildup' },
  { symbol: 'HDFCBANK-FUT', name: 'HDFC Bank', price: 1698.40, changePct: -0.45, basis: -2.10, oiChangePct: -1.8, buildup: 'Long Unwinding' },
  { symbol: 'TCS-FUT', name: 'Tata Consultancy', price: 4320.10, changePct: 0.88, basis: 18.40, oiChangePct: 3.2, buildup: 'Long Buildup' },
  { symbol: 'INFY-FUT', name: 'Infosys', price: 1945.60, changePct: 1.42, basis: 8.90, oiChangePct: 7.9, buildup: 'Long Buildup' },
  { symbol: 'ICICIBANK-FUT', name: 'ICICI Bank', price: 1242.00, changePct: 0.35, basis: 5.10, oiChangePct: 1.2, buildup: 'Long Buildup' },
  { symbol: 'SBIN-FUT', name: 'State Bank of India', price: 812.50, changePct: -1.05, basis: -1.80, oiChangePct: 5.1, buildup: 'Short Buildup' },
  { symbol: 'TATASTEEL-FUT', name: 'Tata Steel', price: 154.20, changePct: 0.72, basis: 0.80, oiChangePct: -3.5, buildup: 'Short Covering' },
  { symbol: 'BHARTIARTL-FUT', name: 'Bharti Airtel', price: 1598.00, changePct: 2.10, basis: 11.20, oiChangePct: 9.4, buildup: 'Long Buildup' },
  { symbol: 'LT-FUT', name: 'Larsen & Toubro', price: 3680.00, changePct: -0.15, basis: 6.50, oiChangePct: -0.8, buildup: 'Long Unwinding' },
  { symbol: 'BAJFINANCE-FUT', name: 'Bajaj Finance', price: 7410.00, changePct: 0.95, basis: 22.00, oiChangePct: 4.1, buildup: 'Long Buildup' },
];

export const FuturesMarketStudio: React.FC = () => {
  const { openTradeModal } = useApp();
  const [underlying, setUnderlying] = useState<string>('NIFTY 50');
  const [contracts, setContracts] = useState<FuturesContract[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedContractSymbol, setSelectedContractSymbol] = useState<string | null>(null);

  const fetchFutures = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/futures/${encodeURIComponent(underlying)}`);
      if (res.ok) {
        const data = await res.json();
        setContracts(data);
        if (data.length > 0 && !selectedContractSymbol) {
          setSelectedContractSymbol(data[0].symbol);
        }
      }
    } catch (err) {
      console.error('Failed to load futures contracts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFutures();
  }, [underlying]);

  const activeContract = useMemo(() => {
    return contracts.find((c) => c.symbol === selectedContractSymbol) || contracts[0] || null;
  }, [contracts, selectedContractSymbol]);

  // Synthetic Level-2 5-depth order book
  const orderBookDepth = useMemo(() => {
    if (!activeContract) return { bids: [], asks: [] };
    const p = activeContract.lastPrice;
    const tick = underlying.includes('NIFTY') ? 0.5 : 0.05;
    const baseLot = activeContract.lotSize || 25;

    const bids = [
      { price: p - tick, qty: baseLot * 14, orders: 8 },
      { price: p - tick * 2, qty: baseLot * 28, orders: 15 },
      { price: p - tick * 3, qty: baseLot * 42, orders: 24 },
      { price: p - tick * 4, qty: baseLot * 35, orders: 19 },
      { price: p - tick * 5, qty: baseLot * 60, orders: 31 },
    ];

    const asks = [
      { price: p + tick, qty: baseLot * 12, orders: 6 },
      { price: p + tick * 2, qty: baseLot * 22, orders: 11 },
      { price: p + tick * 3, qty: baseLot * 38, orders: 20 },
      { price: p + tick * 4, qty: baseLot * 45, orders: 26 },
      { price: p + tick * 5, qty: baseLot * 72, orders: 38 },
    ];

    const maxQty = Math.max(
      ...bids.map((b) => b.qty),
      ...asks.map((a) => a.qty)
    );

    return { bids, asks, maxQty };
  }, [activeContract, underlying]);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200" id="futures-market-studio">
      {/* Header */}
      <div className="bg-surface border border-hairline rounded-xl p-5 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-accent/10 text-accent border border-accent/20">
                NSE NFO DERIVATIVES
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-ai/10 text-ai border border-ai/20">
                BASIS & ROLLOVER ENGINE
              </span>
            </div>
            <h1 className="text-xl font-bold text-ink mt-2 flex items-center gap-3 tracking-tight">
              Futures Market Studio
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Analyze monthly contract expiries, cash-and-carry basis, rollover statistics, cross-asset heatmap, and Level-2 order book depth.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div>
              <label className="text-[10px] uppercase font-semibold text-ink-secondary block mb-1">Underlying Asset</label>
              <select
                id="futures-underlying-selector"
                value={underlying}
                onChange={(e) => {
                  setUnderlying(e.target.value);
                  setSelectedContractSymbol(null);
                }}
                className="bg-sidebar border border-hairline text-ink rounded-lg px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-accent cursor-pointer"
              >
                <option value="NIFTY 50">NIFTY 50 (Index)</option>
                <option value="BANK NIFTY">BANK NIFTY (Index)</option>
                <option value="RELIANCE">RELIANCE (Equity)</option>
                <option value="TCS">TCS (Equity)</option>
                <option value="HDFCBANK">HDFCBANK (Equity)</option>
                <option value="INFY">INFY (Equity)</option>
                <option value="ICICIBANK">ICICIBANK (Equity)</option>
              </select>
            </div>

            <div className="pt-4">
              <button
                id="refresh-futures-btn"
                onClick={fetchFutures}
                disabled={loading}
                className="p-2 rounded-lg bg-sidebar hover:bg-elevated border border-hairline text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                title="Refresh contracts"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-accent' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Contract Selector & Term Structure Cards (Near, Next, Far Month) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {contracts.map((c) => {
          const isPremium = c.basis >= 0;
          const isSelected = activeContract?.symbol === c.symbol;
          // Annualized Cost of Carry (approx. 25 days to expiry)
          const daysToExpiry = c.expiryType === 'NEAR' ? 24 : c.expiryType === 'NEXT' ? 52 : 80;
          const costOfCarryPct = ((c.basis / (c.underlyingSpotPrice || 1)) * (365 / daysToExpiry)) * 100;

          return (
            <div
              key={c.symbol}
              onClick={() => setSelectedContractSymbol(c.symbol)}
              className={`bg-surface border rounded-xl p-4.5 shadow-lg flex flex-col justify-between transition-all cursor-pointer ${
                isSelected
                  ? 'border-accent ring-1 ring-accent/50 bg-surface'
                  : 'border-hairline hover:border-accent/50 hover:bg-elevated'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                    c.expiryType === 'NEAR'
                      ? 'bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20'
                      : c.expiryType === 'NEXT'
                      ? 'bg-accent/10 text-accent border border-accent/20'
                      : 'bg-ai/10 text-ai border border-ai/20'
                  }`}>
                    {c.expiryType} MONTH EXPIRY
                  </span>
                  <span className="text-[11px] text-ink-secondary font-mono flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-ink-muted" />
                    {c.expiry}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="text-[11px] text-ink-secondary">{c.underlying} Futures</div>
                  <div className="text-lg font-bold text-ink font-mono mt-0.5">{c.symbol}</div>
                </div>

                <div className="mt-2.5 flex items-baseline gap-2.5">
                  <div className="text-xl font-bold text-ink font-mono">
                    ₹{c.lastPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                  <div className={`text-xs font-semibold flex items-center font-mono ${
                    c.change >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                  }`}>
                    {c.change >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                    {c.change >= 0 ? `+${c.change}` : c.change} ({c.changePercent}%)
                  </div>
                </div>

                {/* Basis & Cost of Carry Display */}
                <div className="mt-3 p-3 bg-sidebar rounded-lg border border-hairline space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-ink-secondary">Cash & Carry Basis</span>
                    <span className={`font-mono font-bold ${isPremium ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                      {isPremium ? `+₹${c.basis.toFixed(2)} (Premium)` : `-₹${Math.abs(c.basis).toFixed(2)} (Discount)`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-secondary">Annualized Cost of Carry</span>
                    <span className={`font-mono font-semibold ${costOfCarryPct >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                      {costOfCarryPct >= 0 ? '+' : ''}{costOfCarryPct.toFixed(2)}% p.a.
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-secondary">Spot Price</span>
                    <span className="font-mono text-ink">₹{c.underlyingSpotPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-secondary">Open Interest</span>
                    <span className="font-mono text-accent">{(c.openInterest / 100000).toFixed(2)} Lakh qty</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-secondary">Lot Size</span>
                    <span className="font-mono text-ink font-bold">{c.lotSize} qty</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-4 pt-3 border-t border-hairline flex items-center gap-2">
                <button
                  id={`trade-fut-${c.symbol}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    openTradeModal(c.symbol, 'BUY');
                  }}
                  className="w-full py-2 bg-accent hover:bg-accent-strong text-accent-contrast rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Trade Contract</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Row: Open Interest Analysis + Rollover Statistics + Order Book Depth */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Open Interest & Term Structure Analysis */}
        <div className="bg-surface border border-hairline rounded-xl p-5 shadow-xl space-y-3">
          <h2 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
            <PieChart className="w-4 h-4 text-accent" />
            Open Interest Concentration
          </h2>
          <p className="text-[11px] text-ink-secondary">
            Distribution of active contracts across expiry horizons.
          </p>

          <div className="space-y-3 pt-2">
            {contracts.map((c) => {
              const totalOi = contracts.reduce((acc, curr) => acc + curr.openInterest, 0) || 1;
              const sharePct = (c.openInterest / totalOi) * 100;
              return (
                <div key={c.symbol} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-ink font-semibold">{c.expiryType} Month ({c.expiry})</span>
                    <span className="text-accent">{(c.openInterest / 100000).toFixed(2)}L ({sharePct.toFixed(1)}%)</span>
                  </div>
                  <div className="h-2 w-full bg-sidebar rounded-full overflow-hidden border border-hairline">
                    <div
                      style={{ width: `${sharePct}%` }}
                      className={`h-full ${
                        c.expiryType === 'NEAR' ? 'bg-accent' : c.expiryType === 'NEXT' ? 'bg-ai' : 'bg-[#10B981]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-sidebar rounded-lg border border-hairline text-[11px] text-ink-secondary mt-4">
            <div className="flex items-center justify-between text-ink font-semibold mb-1">
              <span>Term State:</span>
              <span className="text-[#22C55E]">Contango (Normal Premium)</span>
            </div>
            Futures carry forward a healthy positive basis, indicating sustained forward demand with no sudden liquidity distress.
          </div>
        </div>

        {/* Rollover Statistics */}
        <div className="bg-surface border border-hairline rounded-xl p-5 shadow-xl space-y-3">
          <h2 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
            <Activity className="w-4 h-4 text-ai" />
            Rollover Statistics
          </h2>
          <p className="text-[11px] text-ink-secondary">
            Expiry rollover progression versus 3-month benchmark.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-sidebar border border-hairline">
              <span className="text-[10px] text-ink-secondary uppercase font-semibold block">Current Rollover</span>
              <div className="text-xl font-bold text-[#22C55E] font-mono mt-0.5">76.4%</div>
              <span className="text-[10px] text-ink-secondary">vs 71.2% 3M Avg</span>
            </div>
            <div className="p-3 rounded-lg bg-sidebar border border-hairline">
              <span className="text-[10px] text-ink-secondary uppercase font-semibold block">Roll Cost / Spread</span>
              <div className="text-xl font-bold text-accent font-mono mt-0.5">+0.48%</div>
              <span className="text-[10px] text-ink-secondary">48.5 pts spread</span>
            </div>
          </div>

          <div className="p-3 bg-sidebar rounded-lg border border-hairline space-y-2 text-xs">
            <div className="flex justify-between items-center text-xs">
              <span className="text-ink-secondary">Market Buildup Signal</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20">
                Aggressive Long Buildup
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-ink-secondary">Roll Window Remaining</span>
              <span className="font-mono text-ink">4 Trading Sessions</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-ink-secondary">Institutional Activity</span>
              <span className="font-mono text-ink">FII Net Buyers (+₹1,840 Cr)</span>
            </div>
          </div>
        </div>

        {/* Level-2 Order Book Depth (Bid / Ask 5-level) */}
        <div className="bg-surface border border-hairline rounded-xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-accent" />
              Level-2 Order Depth
            </h2>
            <span className="text-[10px] font-mono text-ink-secondary truncate max-w-[120px]">
              {activeContract?.symbol}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
            {/* Bids */}
            <div>
              <div className="flex justify-between text-[10px] text-ink-secondary uppercase font-semibold border-b border-hairline pb-1">
                <span>Orders</span>
                <span>Qty</span>
                <span className="text-[#22C55E]">Bid Price</span>
              </div>
              <div className="divide-y divide-[#202833]/40">
                {orderBookDepth.bids.map((b, i) => {
                  const width = (b.qty / orderBookDepth.maxQty) * 100;
                  return (
                    <div key={i} className="relative py-1 flex justify-between text-[11px]">
                      <div
                        style={{ width: `${width}%` }}
                        className="absolute right-0 top-0 bottom-0 bg-[#22C55E]/10 pointer-events-none"
                      />
                      <span className="text-ink-muted relative z-10">{b.orders}</span>
                      <span className="text-ink-secondary relative z-10">{b.qty}</span>
                      <span className="text-[#22C55E] font-bold relative z-10">{b.price.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Asks */}
            <div>
              <div className="flex justify-between text-[10px] text-ink-secondary uppercase font-semibold border-b border-hairline pb-1">
                <span className="text-[#EF4444]">Ask Price</span>
                <span>Qty</span>
                <span>Orders</span>
              </div>
              <div className="divide-y divide-[#202833]/40">
                {orderBookDepth.asks.map((a, i) => {
                  const width = (a.qty / orderBookDepth.maxQty) * 100;
                  return (
                    <div key={i} className="relative py-1 flex justify-between text-[11px]">
                      <div
                        style={{ width: `${width}%` }}
                        className="absolute left-0 top-0 bottom-0 bg-[#EF4444]/10 pointer-events-none"
                      />
                      <span className="text-[#EF4444] font-bold relative z-10">{a.price.toFixed(2)}</span>
                      <span className="text-ink-secondary relative z-10">{a.qty}</span>
                      <span className="text-ink-muted relative z-10">{a.orders}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-between text-[10px] font-mono text-ink-secondary pt-2 border-t border-hairline">
            <span>Total Bid Qty: <strong className="text-[#22C55E]">4,475</strong></span>
            <span>Total Ask Qty: <strong className="text-[#EF4444]">4,725</strong></span>
          </div>
        </div>
      </div>

      {/* Futures Heat Map: Cross-Asset Derivatives Overview */}
      <div className="bg-surface border border-hairline rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <Grid className="w-4 h-4 text-accent" />
              Futures Market Heat Map & Buildup Tracker
            </h3>
            <p className="text-[11px] text-ink-secondary">Real-time derivatives momentum, price action vs OI shift</p>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-mono">
            <span className="flex items-center gap-1 text-[#22C55E]">
              <span className="w-2 h-2 rounded-xs bg-[#22C55E]" /> Long Buildup
            </span>
            <span className="flex items-center gap-1 text-[#EF4444]">
              <span className="w-2 h-2 rounded-xs bg-[#EF4444]" /> Short Buildup
            </span>
            <span className="flex items-center gap-1 text-accent">
              <span className="w-2 h-2 rounded-xs bg-accent" /> Short Covering
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-sidebar text-ink-secondary text-[11px] font-semibold border-b border-hairline">
              <tr>
                <th className="py-2.5 px-4">Instrument</th>
                <th className="py-2.5 px-4 text-right">Futures Price</th>
                <th className="py-2.5 px-4 text-right">Price Chg %</th>
                <th className="py-2.5 px-4 text-right">Basis</th>
                <th className="py-2.5 px-4 text-right">OI Shift %</th>
                <th className="py-2.5 px-4 text-center">Buildup Classification</th>
                <th className="py-2.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202833]/60 font-mono text-[11px]">
              {FUTURES_HEATMAP_DATA.map((item) => {
                const isPricePos = item.changePct >= 0;
                const isOiPos = item.oiChangePct >= 0;

                return (
                  <tr key={item.symbol} className="hover:bg-elevated transition-colors cursor-default">
                    <td className="py-2.5 px-4 font-sans">
                      <span className="font-bold text-ink font-mono block">{item.symbol}</span>
                      <span className="text-[10px] text-ink-secondary">{item.name}</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-ink">
                      ₹{item.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className={`py-2.5 px-4 text-right font-bold ${
                      isPricePos ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }`}>
                      {isPricePos ? '+' : ''}{item.changePct.toFixed(2)}%
                    </td>
                    <td className={`py-2.5 px-4 text-right ${
                      item.basis >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }`}>
                      {item.basis >= 0 ? '+' : ''}₹{item.basis.toFixed(2)}
                    </td>
                    <td className={`py-2.5 px-4 text-right font-semibold ${
                      isOiPos ? 'text-accent' : 'text-ink-secondary'
                    }`}>
                      {isOiPos ? '+' : ''}{item.oiChangePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        item.buildup === 'Long Buildup'
                          ? 'bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20'
                          : item.buildup === 'Short Buildup'
                          ? 'bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20'
                          : item.buildup === 'Short Covering'
                          ? 'bg-accent/10 text-accent border border-accent/20'
                          : 'bg-[#F59E0B]/10 text-[#F59E0B] border border-[#F59E0B]/20'
                      }`}>
                        {item.buildup}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      <button
                        onClick={() => openTradeModal(item.symbol, 'BUY')}
                        className="px-2.5 py-1 rounded bg-sidebar hover:bg-elevated text-ink border border-hairline text-[10px] font-semibold transition-colors cursor-pointer"
                      >
                        Trade
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
