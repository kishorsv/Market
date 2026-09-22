import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Layers,
  ShieldAlert,
  ArrowRight,
  Info,
  Sliders,
  DollarSign,
  BarChart2,
  RefreshCw,
} from 'lucide-react';
import { OptionChain, OptionChainStrike, OptionType } from '../../../lib/market-data/types';
import { useApp } from '../../context/AppContext';

export const OptionChainStudio: React.FC = () => {
  const { openTradeModal } = useApp();
  const [underlying, setUnderlying] = useState<string>('NIFTY 50');
  const [selectedExpiry, setSelectedExpiry] = useState<string>('2026-09-25');
  const [chainData, setChainData] = useState<OptionChain | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewGreeks, setViewGreeks] = useState<boolean>(true);
  const [activeStrategy, setActiveStrategy] = useState<'NONE' | 'LONG_CALL' | 'LONG_PUT' | 'BULL_CALL_SPREAD' | 'STRADDLE'>('NONE');

  const fetchOptionChain = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/option-chain/${encodeURIComponent(underlying)}?expiry=${selectedExpiry}`);
      if (res.ok) {
        const data = await res.json();
        setChainData(data);
        if (data.availableExpiries?.length > 0 && !data.availableExpiries.includes(selectedExpiry)) {
          setSelectedExpiry(data.availableExpiries[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load option chain:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptionChain();
  }, [underlying, selectedExpiry]);

  // Strategy Payoff calculations
  const calculatePayoffPoints = () => {
    if (!chainData) return [];
    const spot = chainData.underlyingPrice;
    const atmStrike = chainData.maxPainStrike || spot;
    const interval = spot * 0.005;
    const points = [];

    for (let i = -15; i <= 15; i++) {
      const p = Math.round(atmStrike + i * interval);
      let payoff = 0;

      if (activeStrategy === 'LONG_CALL') {
        const premium = spot * 0.012;
        payoff = Math.max(-premium, p - atmStrike - premium);
      } else if (activeStrategy === 'LONG_PUT') {
        const premium = spot * 0.012;
        payoff = Math.max(-premium, atmStrike - p - premium);
      } else if (activeStrategy === 'BULL_CALL_SPREAD') {
        const buyStrike = atmStrike;
        const sellStrike = atmStrike + interval * 6;
        const netDebit = spot * 0.008;
        const call1 = Math.max(0, p - buyStrike);
        const call2 = Math.max(0, p - sellStrike);
        payoff = call1 - call2 - netDebit;
      } else if (activeStrategy === 'STRADDLE') {
        const totalPremium = spot * 0.024;
        payoff = Math.max(0, p - atmStrike) + Math.max(0, atmStrike - p) - totalPremium;
      }

      points.push({ price: p, payoff: Math.round(payoff) });
    }
    return points;
  };

  const payoffPoints = calculatePayoffPoints();

  return (
    <div className="space-y-6 pb-12" id="option-chain-studio">
      {/* Header & Controls */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-6 backdrop-blur-md shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                NSE / NFO DERIVATIVES
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                BLACK-SCHOLES GREEKS
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white mt-2 flex items-center gap-3">
              Institutional Option Chain & Greeks
              {chainData && (
                <span className="text-base font-normal text-neutral-400">
                  Spot: <strong className="text-white font-mono">₹{chainData.underlyingPrice.toLocaleString('en-IN')}</strong>
                </span>
              )}
            </h1>
            <p className="text-sm text-neutral-400 mt-1">
              Multi-expiry European option contracts (CE/PE) with real-time Open Interest, Volatility skew, and Greeks.
            </p>
          </div>

          {/* Underlying & Expiry Selectors */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div>
              <label className="text-xs text-neutral-400 block mb-1 font-medium">Underlying</label>
              <select
                id="underlying-selector"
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

            <div>
              <label className="text-xs text-neutral-400 block mb-1 font-medium">Expiry Date</label>
              <select
                id="expiry-selector"
                value={selectedExpiry}
                onChange={(e) => setSelectedExpiry(e.target.value)}
                className="bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:border-blue-500"
              >
                {chainData?.availableExpiries?.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp} {exp === chainData.availableExpiries[0] ? '(Near)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end h-full pt-5">
              <button
                id="toggle-greeks-btn"
                onClick={() => setViewGreeks(!viewGreeks)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                  viewGreeks
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                {viewGreeks ? 'Greeks Active' : 'Show Greeks'}
              </button>
            </div>

            <div className="flex items-end h-full pt-5">
              <button
                id="refresh-chain-btn"
                onClick={fetchOptionChain}
                disabled={loading}
                className="p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors"
                title="Refresh option chain"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Analytics Highlights (PCR, Max Pain, OI) */}
        {chainData && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-neutral-800">
            <div className="bg-neutral-950/60 p-3.5 rounded-lg border border-neutral-800/80">
              <span className="text-xs text-neutral-400 block">PCR (Open Interest)</span>
              <div className="text-lg font-bold text-white font-mono mt-0.5 flex items-center gap-2">
                {chainData.pcrOI}
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${chainData.pcrOI > 1 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  {chainData.pcrOI > 1.2 ? 'Bullish Skew' : chainData.pcrOI < 0.8 ? 'Bearish Skew' : 'Neutral'}
                </span>
              </div>
            </div>

            <div className="bg-neutral-950/60 p-3.5 rounded-lg border border-neutral-800/80">
              <span className="text-xs text-neutral-400 block">Max Pain Strike</span>
              <div className="text-lg font-bold text-amber-400 font-mono mt-0.5">
                ₹{chainData.maxPainStrike.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="bg-neutral-950/60 p-3.5 rounded-lg border border-neutral-800/80">
              <span className="text-xs text-neutral-400 block">Total Call OI</span>
              <div className="text-lg font-bold text-rose-400 font-mono mt-0.5">
                {(chainData.totalCallOI / 100000).toFixed(2)} Lakh
              </div>
            </div>

            <div className="bg-neutral-950/60 p-3.5 rounded-lg border border-neutral-800/80">
              <span className="text-xs text-neutral-400 block">Total Put OI</span>
              <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
                {(chainData.totalPutOI / 100000).toFixed(2)} Lakh
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Payoff Visualizer Strategy Selector */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-6 backdrop-blur-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-400" />
              Interactive Strategy Payoff Visualizer
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Simulate option payoff curves at expiry to analyze break-even points, max risk, and reward profiles.
            </p>
          </div>

          {/* Strategy selection buttons */}
          <div className="flex flex-wrap items-center gap-1.5 bg-neutral-950 p-1 rounded-lg border border-neutral-800">
            {(['NONE', 'LONG_CALL', 'LONG_PUT', 'BULL_CALL_SPREAD', 'STRADDLE'] as const).map((strat) => (
              <button
                key={strat}
                id={`strat-btn-${strat.toLowerCase()}`}
                onClick={() => setActiveStrategy(strat)}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                  activeStrategy === strat
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
              >
                {strat.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Payoff Graph */}
        {activeStrategy !== 'NONE' && (
          <div className="mt-4 p-4 bg-neutral-950 rounded-lg border border-neutral-800">
            <div className="h-44 w-full flex items-end gap-1 relative pt-6 pb-2">
              {/* Zero line */}
              <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-neutral-700 pointer-events-none z-0">
                <span className="absolute right-2 -top-4 text-[10px] text-neutral-500 font-mono">0 P&L</span>
              </div>

              {payoffPoints.map((pt, idx) => {
                const maxPayoff = Math.max(...payoffPoints.map((p) => Math.abs(p.payoff))) || 1;
                const normalizedHeight = Math.min(80, (Math.abs(pt.payoff) / maxPayoff) * 80);
                const isPositive = pt.payoff >= 0;

                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center justify-center h-full relative group"
                  >
                    <div
                      style={{
                        height: `${Math.max(4, normalizedHeight)}%`,
                        marginBottom: isPositive ? 'auto' : undefined,
                        marginTop: !isPositive ? 'auto' : undefined,
                      }}
                      className={`w-full rounded-t-sm transition-all duration-150 ${
                        isPositive ? 'bg-emerald-500/80 hover:bg-emerald-400' : 'bg-rose-500/80 hover:bg-rose-400'
                      }`}
                    />
                    {/* Tooltip on hover */}
                    <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center bg-neutral-800 text-white text-[10px] px-2 py-1 rounded shadow-lg z-20 pointer-events-none whitespace-nowrap">
                      <span>Price: ₹{pt.price}</span>
                      <span className={isPositive ? 'text-emerald-400' : 'text-rose-400'}>
                        P&L: ₹{pt.payoff}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[11px] text-neutral-500 font-mono mt-1 px-1">
              <span>₹{payoffPoints[0]?.price}</span>
              <span className="text-amber-400 font-semibold">ATM: ₹{chainData?.maxPainStrike}</span>
              <span>₹{payoffPoints[payoffPoints.length - 1]?.price}</span>
            </div>
          </div>
        )}
      </div>

      {/* Full Option Chain Table */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl overflow-hidden backdrop-blur-md shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse" id="option-chain-table">
            <thead>
              {/* Primary Header: Calls / Strike / Puts */}
              <tr className="bg-neutral-950 border-b border-neutral-800">
                <th colSpan={viewGreeks ? 7 : 5} className="py-2.5 px-4 text-center font-bold text-emerald-400 uppercase tracking-wider bg-emerald-950/20 border-r border-neutral-800">
                  CALL OPTIONS (CE)
                </th>
                <th className="py-2.5 px-6 text-center font-bold text-amber-400 uppercase tracking-wider bg-neutral-900 border-r border-neutral-800">
                  STRIKE
                </th>
                <th colSpan={viewGreeks ? 7 : 5} className="py-2.5 px-4 text-center font-bold text-rose-400 uppercase tracking-wider bg-rose-950/20">
                  PUT OPTIONS (PE)
                </th>
              </tr>

              {/* Sub Columns */}
              <tr className="bg-neutral-950/80 text-neutral-400 border-b border-neutral-800 font-mono text-[11px]">
                <th className="py-2 px-3 text-right">OI (Lakh)</th>
                <th className="py-2 px-3 text-right">Vol</th>
                <th className="py-2 px-2 text-right">IV%</th>
                {viewGreeks && (
                  <>
                    <th className="py-2 px-2 text-right text-blue-400">Δ Delta</th>
                    <th className="py-2 px-2 text-right text-purple-400">Θ Theta</th>
                  </>
                )}
                <th className="py-2 px-3 text-right text-white">LTP</th>
                <th className="py-2 px-3 text-right border-r border-neutral-800">Chg</th>

                {/* Strike Column */}
                <th className="py-2 px-6 text-center font-bold text-white bg-neutral-900/90 border-r border-neutral-800">
                  PRICE
                </th>

                {/* Put Columns */}
                <th className="py-2 px-3 text-left text-white">LTP</th>
                <th className="py-2 px-3 text-left">Chg</th>
                {viewGreeks && (
                  <>
                    <th className="py-2 px-2 text-left text-blue-400">Δ Delta</th>
                    <th className="py-2 px-2 text-left text-purple-400">Θ Theta</th>
                  </>
                )}
                <th className="py-2 px-2 text-left">IV%</th>
                <th className="py-2 px-3 text-left">Vol</th>
                <th className="py-2 px-3 text-left">OI (Lakh)</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-800/60 font-mono text-[12px]">
              {chainData?.strikes.map((s) => {
                const isATM = s.isATM;
                return (
                  <tr
                    key={s.strikePrice}
                    className={`hover:bg-neutral-800/40 transition-colors ${
                      isATM ? 'bg-amber-500/10 font-bold' : ''
                    }`}
                  >
                    {/* Call Side */}
                    <td className="py-2 px-3 text-right text-neutral-300">
                      {(s.call.openInterest / 100000).toFixed(2)}
                    </td>
                    <td className="py-2 px-3 text-right text-neutral-400">
                      {s.call.volume > 1000 ? `${(s.call.volume / 1000).toFixed(1)}k` : s.call.volume}
                    </td>
                    <td className="py-2 px-2 text-right text-neutral-400">
                      {s.call.impliedVolatility}%
                    </td>
                    {viewGreeks && (
                      <>
                        <td className="py-2 px-2 text-right text-blue-300">
                          {s.call.greeks?.delta.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-right text-purple-300">
                          {s.call.greeks?.theta.toFixed(1)}
                        </td>
                      </>
                    )}
                    <td className="py-2 px-3 text-right text-white font-semibold cursor-pointer hover:underline hover:text-emerald-400"
                        onClick={() => openTradeModal(s.call.symbol, s.call.ltp)}>
                      ₹{s.call.ltp.toFixed(2)}
                    </td>
                    <td className={`py-2 px-3 text-right border-r border-neutral-800 ${s.call.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {s.call.change >= 0 ? `+${s.call.change}` : s.call.change}
                    </td>

                    {/* STRIKE */}
                    <td className={`py-2 px-6 text-center font-bold border-r border-neutral-800 ${
                      isATM ? 'text-amber-400 bg-amber-500/20' : 'text-neutral-200 bg-neutral-900/60'
                    }`}>
                      {s.strikePrice}
                      {isATM && <span className="ml-1.5 text-[9px] uppercase px-1 py-0.2 bg-amber-500 text-neutral-950 rounded font-black">ATM</span>}
                    </td>

                    {/* Put Side */}
                    <td className="py-2 px-3 text-left text-white font-semibold cursor-pointer hover:underline hover:text-rose-400"
                        onClick={() => openTradeModal(s.put.symbol, s.put.ltp)}>
                      ₹{s.put.ltp.toFixed(2)}
                    </td>
                    <td className={`py-2 px-3 text-left ${s.put.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {s.put.change >= 0 ? `+${s.put.change}` : s.put.change}
                    </td>
                    {viewGreeks && (
                      <>
                        <td className="py-2 px-2 text-left text-blue-300">
                          {s.put.greeks?.delta.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-left text-purple-300">
                          {s.put.greeks?.theta.toFixed(1)}
                        </td>
                      </>
                    )}
                    <td className="py-2 px-2 text-left text-neutral-400">
                      {s.put.impliedVolatility}%
                    </td>
                    <td className="py-2 px-3 text-left text-neutral-400">
                      {s.put.volume > 1000 ? `${(s.put.volume / 1000).toFixed(1)}k` : s.put.volume}
                    </td>
                    <td className="py-2 px-3 text-left text-neutral-300">
                      {(s.put.openInterest / 100000).toFixed(2)}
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
