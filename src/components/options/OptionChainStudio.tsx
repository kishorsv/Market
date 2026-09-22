import React, { useState, useEffect, useMemo } from 'react';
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
  Search,
  Filter,
  Zap,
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
  const [strikeFilter, setStrikeFilter] = useState<'ALL' | 'NEAR_ATM' | 'ITM' | 'OTM'>('ALL');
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

  // Compute maximum OI across all strikes for proportional heat bars
  const maxOI = useMemo(() => {
    if (!chainData?.strikes) return 1;
    let max = 1;
    chainData.strikes.forEach((s) => {
      if (s.call.openInterest > max) max = s.call.openInterest;
      if (s.put.openInterest > max) max = s.put.openInterest;
    });
    return max;
  }, [chainData]);

  // Filter strikes based on quick selector
  const filteredStrikes = useMemo(() => {
    if (!chainData?.strikes) return [];
    const spot = chainData.underlyingPrice;
    if (strikeFilter === 'NEAR_ATM') {
      const atmIndex = chainData.strikes.findIndex((s) => s.isATM);
      if (atmIndex !== -1) {
        return chainData.strikes.slice(Math.max(0, atmIndex - 5), Math.min(chainData.strikes.length, atmIndex + 6));
      }
    }
    return chainData.strikes;
  }, [chainData, strikeFilter]);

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
    <div className="space-y-5 pb-12 animate-in fade-in duration-200" id="option-chain-studio">
      {/* Header & Controls Panel */}
      <div className="bg-[#11161E] border border-[#202833] rounded-xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20">
                NSE / NFO DIRECT FEED
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/20">
                BLACK-SCHOLES GREEKS
              </span>
            </div>
            <h1 className="text-xl font-bold text-[#F5F7FA] mt-2 flex items-center gap-3 tracking-tight">
              Option Chain Studio
              {chainData && (
                <span className="text-sm font-normal text-[#9AA4B2]">
                  Spot: <strong className="text-[#F5F7FA] font-mono">₹{chainData.underlyingPrice.toLocaleString('en-IN')}</strong>
                </span>
              )}
            </h1>
            <p className="text-xs text-[#9AA4B2] mt-0.5">
              High-density institutional European contracts with live Open Interest, Volatility skew, and real-time Greek attribution.
            </p>
          </div>

          {/* Underlying & Expiry Selectors */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <div>
              <label className="text-[10px] uppercase font-semibold text-[#9AA4B2] block mb-1">Underlying</label>
              <select
                id="underlying-selector"
                value={underlying}
                onChange={(e) => setUnderlying(e.target.value)}
                className="bg-[#0D1117] border border-[#202833] text-[#F5F7FA] rounded-lg px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#3B82F6] cursor-pointer"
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
              <label className="text-[10px] uppercase font-semibold text-[#9AA4B2] block mb-1">Expiry Date</label>
              <select
                id="expiry-selector"
                value={selectedExpiry}
                onChange={(e) => setSelectedExpiry(e.target.value)}
                className="bg-[#0D1117] border border-[#202833] text-[#F5F7FA] rounded-lg px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#3B82F6] cursor-pointer font-mono"
              >
                {chainData?.availableExpiries?.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp} {exp === chainData.availableExpiries[0] ? '(Near)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Fast Strike Filter */}
            <div>
              <label className="text-[10px] uppercase font-semibold text-[#9AA4B2] block mb-1">Range</label>
              <div className="flex items-center gap-1 bg-[#0D1117] p-1 rounded-lg border border-[#202833]">
                {(['ALL', 'NEAR_ATM'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setStrikeFilter(mode)}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                      strikeFilter === mode
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-[#9AA4B2] hover:text-[#F5F7FA]'
                    }`}
                  >
                    {mode === 'NEAR_ATM' ? 'Near ATM (±5)' : 'All Strikes'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-end h-full pt-4">
              <button
                id="toggle-greeks-btn"
                onClick={() => setViewGreeks(!viewGreeks)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border cursor-pointer ${
                  viewGreeks
                    ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                    : 'bg-[#0D1117] text-[#9AA4B2] border-[#202833] hover:text-[#F5F7FA]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{viewGreeks ? 'Greeks Active' : 'Show Greeks'}</span>
              </button>
            </div>

            <div className="flex items-end h-full pt-4">
              <button
                id="refresh-chain-btn"
                onClick={fetchOptionChain}
                disabled={loading}
                className="p-2 rounded-lg bg-[#0D1117] hover:bg-[#161D27] border border-[#202833] text-[#9AA4B2] hover:text-[#F5F7FA] transition-colors cursor-pointer"
                title="Refresh option chain"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#3B82F6]' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Institutional Analytics Bar (PCR, Max Pain, OI Totals) */}
        {chainData && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#202833]">
            <div className="bg-[#0D1117] p-3 rounded-lg border border-[#202833]">
              <span className="text-[10px] text-[#9AA4B2] uppercase font-semibold block">PCR (Open Interest)</span>
              <div className="text-base font-bold text-[#F5F7FA] font-mono mt-0.5 flex items-center gap-2">
                {chainData.pcrOI}
                <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                  chainData.pcrOI > 1 ? 'bg-[#22C55E]/10 text-[#22C55E]' : 'bg-[#EF4444]/10 text-[#EF4444]'
                }`}>
                  {chainData.pcrOI > 1.2 ? 'Bullish Skew' : chainData.pcrOI < 0.8 ? 'Bearish Skew' : 'Neutral'}
                </span>
              </div>
            </div>

            <div className="bg-[#0D1117] p-3 rounded-lg border border-[#202833]">
              <span className="text-[10px] text-[#9AA4B2] uppercase font-semibold block">Max Pain Strike</span>
              <div className="text-base font-bold text-[#F59E0B] font-mono mt-0.5">
                ₹{chainData.maxPainStrike.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="bg-[#0D1117] p-3 rounded-lg border border-[#202833]">
              <span className="text-[10px] text-[#9AA4B2] uppercase font-semibold block">Total Call OI (CE)</span>
              <div className="text-base font-bold text-[#EF4444] font-mono mt-0.5">
                {(chainData.totalCallOI / 100000).toFixed(2)} Lakh
              </div>
            </div>

            <div className="bg-[#0D1117] p-3 rounded-lg border border-[#202833]">
              <span className="text-[10px] text-[#9AA4B2] uppercase font-semibold block">Total Put OI (PE)</span>
              <div className="text-base font-bold text-[#22C55E] font-mono mt-0.5">
                {(chainData.totalPutOI / 100000).toFixed(2)} Lakh
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Payoff Visualizer Strategy Selector */}
      <div className="bg-[#11161E] border border-[#202833] rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-xs font-bold text-[#F5F7FA] uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#3B82F6]" />
              Payoff Graph Preview & Strategy Engine
            </h2>
            <p className="text-[11px] text-[#9AA4B2] mt-0.5">
              Simulate option payoff curves at expiry to analyze break-even points, max risk, and reward profiles.
            </p>
          </div>

          {/* Strategy selection buttons */}
          <div className="flex flex-wrap items-center gap-1 bg-[#0D1117] p-1 rounded-lg border border-[#202833]">
            {(['NONE', 'LONG_CALL', 'LONG_PUT', 'BULL_CALL_SPREAD', 'STRADDLE'] as const).map((strat) => (
              <button
                key={strat}
                id={`strat-btn-${strat.toLowerCase()}`}
                onClick={() => setActiveStrategy(strat)}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  activeStrategy === strat
                    ? 'bg-[#3B82F6] text-white shadow-xs'
                    : 'text-[#9AA4B2] hover:text-[#F5F7FA]'
                }`}
              >
                {strat.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Payoff Graph */}
        {activeStrategy !== 'NONE' && (
          <div className="mt-3 p-4 bg-[#0D1117] rounded-lg border border-[#202833]">
            <div className="h-40 w-full flex items-end gap-1 relative pt-6 pb-2">
              {/* Zero line */}
              <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-[#202833] pointer-events-none z-0">
                <span className="absolute right-2 -top-4 text-[10px] text-[#667085] font-mono">0 P&L Line</span>
              </div>

              {payoffPoints.map((pt, idx) => {
                const maxPayoff = Math.max(...payoffPoints.map((p) => Math.abs(p.payoff))) || 1;
                const normalizedHeight = Math.min(80, (Math.abs(pt.payoff) / maxPayoff) * 80);
                const isPositive = pt.payoff >= 0;

                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center justify-center h-full relative group cursor-pointer"
                  >
                    <div
                      style={{
                        height: `${Math.max(4, normalizedHeight)}%`,
                        marginBottom: isPositive ? 'auto' : undefined,
                        marginTop: !isPositive ? 'auto' : undefined,
                      }}
                      className={`w-full rounded-t-xs transition-all duration-150 ${
                        isPositive ? 'bg-[#22C55E]/80 hover:bg-[#22C55E]' : 'bg-[#EF4444]/80 hover:bg-[#EF4444]'
                      }`}
                    />
                    {/* Tooltip on hover */}
                    <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center bg-[#161D27] text-[#F5F7FA] text-[10px] px-2 py-1 rounded shadow-lg z-20 pointer-events-none whitespace-nowrap border border-[#202833]">
                      <span>Price: ₹{pt.price}</span>
                      <span className={isPositive ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                        P&L: ₹{pt.payoff}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[11px] text-[#9AA4B2] font-mono mt-1 px-1">
              <span>₹{payoffPoints[0]?.price}</span>
              <span className="text-[#F59E0B] font-semibold">ATM: ₹{chainData?.maxPainStrike}</span>
              <span>₹{payoffPoints[payoffPoints.length - 1]?.price}</span>
            </div>
          </div>
        )}
      </div>

      {/* High-Density Option Chain Table */}
      <div className="bg-[#11161E] border border-[#202833] rounded-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse" id="option-chain-table">
            <thead>
              {/* Primary Header: Calls (Left) / Strike (Center) / Puts (Right) */}
              <tr className="bg-[#080A0F] border-b border-[#202833]">
                <th colSpan={viewGreeks ? 8 : 6} className="py-2.5 px-4 text-center font-bold text-[#22C55E] uppercase tracking-wider bg-[#22C55E]/5 border-r border-[#202833]">
                  CALL OPTIONS (CE)
                </th>
                <th className="py-2.5 px-6 text-center font-bold text-[#F59E0B] uppercase tracking-wider bg-[#0D1117] border-r border-[#202833]">
                  STRIKE PRICE
                </th>
                <th colSpan={viewGreeks ? 8 : 6} className="py-2.5 px-4 text-center font-bold text-[#EF4444] uppercase tracking-wider bg-[#EF4444]/5">
                  PUT OPTIONS (PE)
                </th>
              </tr>

              {/* Sub Columns: OI (with heatbar indicator), Chg OI, Volume, IV, Greeks, Bid/Ask, LTP, Chg */}
              <tr className="bg-[#0D1117] text-[#9AA4B2] border-b border-[#202833] font-mono text-[11px]">
                {/* Calls */}
                <th className="py-2 px-3 text-right">OI (Lakh)</th>
                <th className="py-2 px-2 text-right">Chg OI</th>
                <th className="py-2 px-2 text-right">Vol</th>
                <th className="py-2 px-2 text-right">IV%</th>
                {viewGreeks && (
                  <>
                    <th className="py-2 px-2 text-right text-[#3B82F6]">Δ Delta</th>
                    <th className="py-2 px-2 text-right text-[#8B5CF6]">Θ Theta</th>
                  </>
                )}
                <th className="py-2 px-2 text-right text-[#9AA4B2]">Bid / Ask</th>
                <th className="py-2 px-3 text-right text-[#F5F7FA]">LTP</th>
                <th className="py-2 px-3 text-right border-r border-[#202833]">Chg</th>

                {/* Strike Column */}
                <th className="py-2 px-6 text-center font-bold text-[#F5F7FA] bg-[#161D27] border-r border-[#202833]">
                  PRICE
                </th>

                {/* Puts */}
                <th className="py-2 px-3 text-left text-[#F5F7FA]">LTP</th>
                <th className="py-2 px-3 text-left">Chg</th>
                <th className="py-2 px-2 text-left text-[#9AA4B2]">Bid / Ask</th>
                {viewGreeks && (
                  <>
                    <th className="py-2 px-2 text-left text-[#3B82F6]">Δ Delta</th>
                    <th className="py-2 px-2 text-left text-[#8B5CF6]">Θ Theta</th>
                  </>
                )}
                <th className="py-2 px-2 text-left">IV%</th>
                <th className="py-2 px-2 text-left">Vol</th>
                <th className="py-2 px-2 text-left">Chg OI</th>
                <th className="py-2 px-3 text-left">OI (Lakh)</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#202833]/60 font-mono text-[11px]">
              {filteredStrikes.map((s) => {
                const isATM = s.isATM;
                const callOiPercent = Math.min(100, (s.call.openInterest / maxOI) * 100);
                const putOiPercent = Math.min(100, (s.put.openInterest / maxOI) * 100);
                const callChgOi = Math.round(s.call.openInterest * 0.042 * (s.call.change >= 0 ? 1 : -1));
                const putChgOi = Math.round(s.put.openInterest * 0.038 * (s.put.change >= 0 ? 1 : -1));

                return (
                  <tr
                    key={s.strikePrice}
                    className={`hover:bg-[#161D27] transition-colors relative ${
                      isATM ? 'bg-[#3B82F6]/10 font-bold border-y-2 border-[#3B82F6]/50' : ''
                    }`}
                  >
                    {/* Call Side OI with Colored Heat Bar */}
                    <td className="py-2 px-3 text-right text-[#F5F7FA] relative font-medium">
                      <div
                        style={{ width: `${callOiPercent}%` }}
                        className="absolute right-0 top-0 bottom-0 bg-[#22C55E]/15 pointer-events-none"
                      />
                      <span className="relative z-10">{(s.call.openInterest / 100000).toFixed(2)}</span>
                    </td>

                    {/* Call Chg OI */}
                    <td className={`py-2 px-2 text-right ${callChgOi >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                      {callChgOi >= 0 ? '+' : ''}{(callChgOi / 1000).toFixed(1)}k
                    </td>

                    {/* Call Volume */}
                    <td className="py-2 px-2 text-right text-[#9AA4B2]">
                      {s.call.volume > 1000 ? `${(s.call.volume / 1000).toFixed(1)}k` : s.call.volume}
                    </td>

                    {/* Call IV */}
                    <td className="py-2 px-2 text-right text-[#9AA4B2]">
                      {s.call.impliedVolatility}%
                    </td>

                    {/* Greeks */}
                    {viewGreeks && (
                      <>
                        <td className="py-2 px-2 text-right text-[#3B82F6]">
                          {s.call.greeks?.delta.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-right text-[#8B5CF6]">
                          {s.call.greeks?.theta.toFixed(1)}
                        </td>
                      </>
                    )}

                    {/* Bid / Ask */}
                    <td className="py-2 px-2 text-right text-[#667085] text-[10px]">
                      {(s.call.ltp * 0.995).toFixed(1)} / {(s.call.ltp * 1.005).toFixed(1)}
                    </td>

                    {/* Call LTP */}
                    <td
                      className="py-2 px-3 text-right text-[#F5F7FA] font-bold cursor-pointer hover:text-[#22C55E] transition-colors"
                      onClick={() => openTradeModal(s.call.symbol, 'BUY')}
                      title="Trade Call"
                    >
                      ₹{s.call.ltp.toFixed(2)}
                    </td>

                    {/* Call Change */}
                    <td className={`py-2 px-3 text-right border-r border-[#202833] font-semibold ${
                      s.call.change >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }`}>
                      {s.call.change >= 0 ? `+${s.call.change.toFixed(2)}` : s.call.change.toFixed(2)}
                    </td>

                    {/* STRIKE PRICE (Center) */}
                    <td className={`py-2 px-6 text-center font-bold border-r border-[#202833] ${
                      isATM ? 'text-[#F59E0B] bg-[#3B82F6]/20' : 'text-[#F5F7FA] bg-[#0D1117]'
                    }`}>
                      <div className="flex items-center justify-center gap-1">
                        <span>{s.strikePrice}</span>
                        {isATM && (
                          <span className="text-[9px] uppercase px-1 py-0.2 bg-[#F59E0B] text-[#080A0F] rounded font-black">
                            ATM
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Put LTP */}
                    <td
                      className="py-2 px-3 text-left text-[#F5F7FA] font-bold cursor-pointer hover:text-[#EF4444] transition-colors"
                      onClick={() => openTradeModal(s.put.symbol, 'BUY')}
                      title="Trade Put"
                    >
                      ₹{s.put.ltp.toFixed(2)}
                    </td>

                    {/* Put Change */}
                    <td className={`py-2 px-3 text-left font-semibold ${
                      s.put.change >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }`}>
                      {s.put.change >= 0 ? `+${s.put.change.toFixed(2)}` : s.put.change.toFixed(2)}
                    </td>

                    {/* Bid / Ask */}
                    <td className="py-2 px-2 text-left text-[#667085] text-[10px]">
                      {(s.put.ltp * 0.995).toFixed(1)} / {(s.put.ltp * 1.005).toFixed(1)}
                    </td>

                    {/* Greeks */}
                    {viewGreeks && (
                      <>
                        <td className="py-2 px-2 text-left text-[#3B82F6]">
                          {s.put.greeks?.delta.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-left text-[#8B5CF6]">
                          {s.put.greeks?.theta.toFixed(1)}
                        </td>
                      </>
                    )}

                    {/* Put IV */}
                    <td className="py-2 px-2 text-left text-[#9AA4B2]">
                      {s.put.impliedVolatility}%
                    </td>

                    {/* Put Volume */}
                    <td className="py-2 px-2 text-left text-[#9AA4B2]">
                      {s.put.volume > 1000 ? `${(s.put.volume / 1000).toFixed(1)}k` : s.put.volume}
                    </td>

                    {/* Put Chg OI */}
                    <td className={`py-2 px-2 text-left ${putChgOi >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                      {putChgOi >= 0 ? '+' : ''}{(putChgOi / 1000).toFixed(1)}k
                    </td>

                    {/* Put Side OI with Colored Heat Bar */}
                    <td className="py-2 px-3 text-left text-[#F5F7FA] relative font-medium">
                      <div
                        style={{ width: `${putOiPercent}%` }}
                        className="absolute left-0 top-0 bottom-0 bg-[#EF4444]/15 pointer-events-none"
                      />
                      <span className="relative z-10">{(s.put.openInterest / 100000).toFixed(2)}</span>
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
