import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { FuturesContract } from '../../../lib/market-data/types';
import { useApp } from '../../context/AppContext';

export const FuturesMarketStudio: React.FC = () => {
  const { openTradeModal } = useApp();
  const [underlying, setUnderlying] = useState<string>('NIFTY 50');
  const [contracts, setContracts] = useState<FuturesContract[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchFutures = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/futures/${encodeURIComponent(underlying)}`);
      if (res.ok) {
        const data = await res.json();
        setContracts(data);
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

  return (
    <div className="space-y-6 pb-12" id="futures-market-studio">
      {/* Header */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-6 backdrop-blur-md shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                NSE NFO FUTURES
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                BASIS & ROLLOVER ENGINE
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white mt-2 flex items-center gap-3">
              Futures Derivatives & Term Structure
            </h1>
            <p className="text-sm text-neutral-400 mt-1">
              Analyze monthly contract expiries, cash-and-carry basis premium/discount, open interest concentration, and rollover trends.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div>
              <label className="text-xs text-neutral-400 block mb-1 font-medium">Underlying Instrument</label>
              <select
                id="futures-underlying-selector"
                value={underlying}
                onChange={(e) => setUnderlying(e.target.value)}
                className="bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:border-blue-500"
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

            <div className="pt-5">
              <button
                id="refresh-futures-btn"
                onClick={fetchFutures}
                disabled={loading}
                className="p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors"
                title="Refresh contracts"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Contract Cards (Near, Next, Far Month) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {contracts.map((c) => {
          const isPremium = c.basis >= 0;
          return (
            <motion.div
              key={c.symbol}
              whileHover={{ y: -3 }}
              className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-5 backdrop-blur-md shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                    c.expiryType === 'NEAR'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : c.expiryType === 'NEXT'
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  }`}>
                    {c.expiryType} MONTH EXPIRY
                  </span>
                  <span className="text-xs text-neutral-400 font-mono flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {c.expiry}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="text-xs text-neutral-400">{c.underlying} Futures</div>
                  <div className="text-xl font-black text-white font-mono mt-0.5">{c.symbol}</div>
                </div>

                <div className="mt-3 flex items-baseline gap-3">
                  <div className="text-2xl font-black text-white font-mono">
                    ₹{c.lastPrice.toLocaleString('en-IN')}
                  </div>
                  <div className={`text-sm font-semibold flex items-center font-mono ${
                    c.change >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {c.change >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    {c.change >= 0 ? `+${c.change}` : c.change} ({c.changePercent}%)
                  </div>
                </div>

                {/* Basis & Premium */}
                <div className="mt-4 p-3 bg-neutral-950/70 rounded-lg border border-neutral-800 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Cash-and-Carry Basis</span>
                    <span className={`font-mono font-semibold ${isPremium ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isPremium ? `+₹${c.basis} (Premium)` : `-₹${Math.abs(c.basis)} (Discount)`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Spot Price</span>
                    <span className="font-mono text-neutral-200">₹{c.underlyingSpotPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Open Interest</span>
                    <span className="font-mono text-blue-400">{(c.openInterest / 100000).toFixed(2)} Lakh contracts</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Lot Size</span>
                    <span className="font-mono text-white font-bold">{c.lotSize} qty</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-5 pt-3 border-t border-neutral-800/80 flex items-center gap-2">
                <button
                  id={`trade-fut-${c.symbol}`}
                  onClick={() => openTradeModal(c.symbol, c.lastPrice)}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  Trade Futures Contract
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Term Structure & Basis Curve Explanation */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-6 backdrop-blur-md">
        <h2 className="text-base font-bold text-white flex items-center gap-2 mb-2">
          <Layers className="w-4 h-4 text-blue-400" />
          Term Structure & Contango/Backwardation Analysis
        </h2>
        <p className="text-xs text-neutral-400 leading-relaxed">
          When futures prices trade above the underlying spot price (Basis &gt; 0), the market is in <strong>Contango</strong>, reflecting normal cost-of-carry (interest rates less dividend yield). When futures trade below spot (Basis &lt; 0), the market is in <strong>Backwardation</strong>, typically indicating strong physical or cash demand or impending high dividend distribution.
        </p>
      </div>
    </div>
  );
};
