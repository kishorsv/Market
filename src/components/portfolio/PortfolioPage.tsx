import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Sparkline } from '../common/Sparkline';
import {
  Briefcase,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Sliders,
  RotateCcw,
  CheckCircle2,
  Clock,
  ExternalLink,
  Shield,
  Layers,
  Sparkles,
} from 'lucide-react';
import { OrderSide } from '../../types/stock';

export const PortfolioPage: React.FC = () => {
  const {
    paperPortfolio,
    livePrices,
    openTradeModal,
    closePaperPosition,
    setSelectedSymbol,
    setActivePage,
  } = useApp();

  const [selectedTimeframe, setSelectedTimeframe] = useState<'1D' | '1W' | '1M' | 'YTD' | 'ALL'>('1M');

  // Compute live portfolio metrics
  const { totalValue, totalInvested, todayReturn, todayReturnPct, totalProfitLoss, totalProfitLossPct } = useMemo(() => {
    let holdingsValue = 0;
    let initialCost = 0;

    paperPortfolio.positions.forEach((pos) => {
      const live = livePrices[pos.symbol];
      const curPrice = live?.price ?? pos.currentPrice;
      holdingsValue += curPrice * pos.shares;
      initialCost += pos.averageCost * pos.shares;
    });

    const val = paperPortfolio.cashBalance + holdingsValue;
    const initialCap = paperPortfolio.initialCapital || 100000;
    const totalPnl = val - initialCap;
    const totalPnlPct = (totalPnl / initialCap) * 100;

    // Simulated day delta for demonstration of active market session
    const dayPnl = holdingsValue * 0.0142;
    const dayPnlPct = (dayPnl / (val || 1)) * 100;

    return {
      totalValue: val,
      totalInvested: initialCost,
      todayReturn: dayPnl,
      todayReturnPct: dayPnlPct,
      totalProfitLoss: totalPnl,
      totalProfitLossPct: totalPnlPct,
    };
  }, [paperPortfolio, livePrices]);

  // Synthetic performance curve matching portfolio history
  const performanceCurve = useMemo(() => {
    const base = paperPortfolio.initialCapital || 100000;
    const current = totalValue;
    const steps = 30;
    const points: number[] = [];
    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const randomWiggle = Math.sin(i * 0.8) * (base * 0.012);
      const val = base + (current - base) * progress + randomWiggle;
      points.push(Math.round(val));
    }
    points[points.length - 1] = current;
    return points;
  }, [paperPortfolio.initialCapital, totalValue]);

  const handleAssetClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('predictor');
  };

  const isTodayPositive = todayReturn >= 0;
  const isTotalPositive = totalProfitLoss >= 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#11141e] border border-[#222738] rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Institutional Portfolio</h1>
            <p className="text-xs text-neutral-400">
              Live multi-asset positions, equity curves, and performance attribution
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openTradeModal(undefined, 'BUY')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Execute Trade</span>
          </button>
        </div>
      </div>

      {/* Top Value Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Value */}
        <div className="bg-[#121520] border border-[#23283a] rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-1">
            Total Portfolio Value
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight font-tabular">
            ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-neutral-500 mt-2 flex items-center justify-between">
            <span>Cash: ${paperPortfolio.cashBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span>Allocated: ${totalInvested.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-1 bg-blue-500" />
        </div>

        {/* Today's Return */}
        <div className="bg-[#121520] border border-[#23283a] rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-1">
            Today's Return
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl sm:text-3xl font-bold font-mono tracking-tight font-tabular ${
              isTodayPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              {isTodayPositive ? '+' : ''}${Math.abs(todayReturn).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
              isTodayPositive
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            }`}>
              {isTodayPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {isTodayPositive ? '+' : ''}{todayReturnPct.toFixed(2)}%
            </span>
          </div>
          <div className="text-xs text-neutral-500 mt-2">
            Simulated session mark-to-market
          </div>
        </div>

        {/* Total Return */}
        <div className="bg-[#121520] border border-[#23283a] rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-1">
            Total Return (All-Time)
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl sm:text-3xl font-bold font-mono tracking-tight font-tabular ${
              isTotalPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              {isTotalPositive ? '+' : ''}${Math.abs(totalProfitLoss).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
              isTotalPositive
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            }`}>
              {isTotalPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {isTotalPositive ? '+' : ''}{totalProfitLossPct.toFixed(2)}%
            </span>
          </div>
          <div className="text-xs text-neutral-500 mt-2">
            Baseline capital: ${(paperPortfolio.initialCapital || 100000).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Performance Curve Chart Section */}
      <div className="bg-[#121520] border border-[#23283a] rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Portfolio Performance</h3>
            <p className="text-xs text-neutral-400">Equity curve trajectory and cumulative returns</p>
          </div>
          <div className="flex items-center gap-1 bg-[#181c2b] p-1 rounded-xl border border-[#282e42]">
            {(['1D', '1W', '1M', 'YTD', 'ALL'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setSelectedTimeframe(tf)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  selectedTimeframe === tf
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="h-44 w-full flex items-end pt-4">
          <Sparkline
            data={performanceCurve}
            width={900}
            height={160}
            isPositive={isTotalPositive}
            className="w-full h-full"
            strokeWidth={2}
          />
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-[#121520] border border-[#23283a] rounded-2xl shadow-xl overflow-hidden">
        <div className="p-5 border-b border-[#23283a] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Active Holdings ({paperPortfolio.positions.length})
            </h3>
            <p className="text-xs text-neutral-400">Live securities marked against realtime prices</p>
          </div>
          <button
            onClick={() => openTradeModal(undefined, 'BUY')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Position</span>
          </button>
        </div>

        {paperPortfolio.positions.length === 0 ? (
          <div className="p-12 text-center text-neutral-400 space-y-3">
            <Briefcase className="w-10 h-10 mx-auto text-neutral-600 opacity-40" />
            <h4 className="font-semibold text-sm text-neutral-300">No active positions yet</h4>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Open a simulated order from the market overview, watchlist, or trade execution terminal.
            </p>
            <button
              onClick={() => openTradeModal('NVDA', 'BUY')}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors"
            >
              Simulate First Trade
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151926] text-neutral-400 uppercase tracking-wider text-[10px] font-semibold border-b border-[#23283a]">
                <tr>
                  <th className="py-3.5 px-4">Asset</th>
                  <th className="py-3.5 px-4 text-right">Quantity</th>
                  <th className="py-3.5 px-4 text-right">Avg Price</th>
                  <th className="py-3.5 px-4 text-right">Current Price</th>
                  <th className="py-3.5 px-4 text-right">Market Value</th>
                  <th className="py-3.5 px-4 text-right">P/L ($)</th>
                  <th className="py-3.5 px-4 text-right">P/L (%)</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2333] font-tabular">
                {paperPortfolio.positions.map((pos) => {
                  const live = livePrices[pos.symbol];
                  const curPrice = live?.price ?? pos.currentPrice;
                  const mktVal = curPrice * pos.shares;
                  const costVal = pos.averageCost * pos.shares;
                  const pnl = mktVal - costVal;
                  const pnlPct = costVal > 0 ? (pnl / costVal) * 100 : 0;
                  const isPos = pnl >= 0;

                  return (
                    <tr
                      key={pos.id}
                      className="hover:bg-[#171b29] transition-colors group"
                    >
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleAssetClick(pos.symbol)}
                          className="flex items-center gap-2.5 text-left group-hover:text-blue-400 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-lg bg-neutral-800 text-white font-bold flex items-center justify-center text-[10px] border border-neutral-700">
                            {pos.symbol.substring(0, 3)}
                          </div>
                          <div>
                            <span className="font-bold text-white text-xs block">{pos.symbol}</span>
                            <span className="text-[10px] text-neutral-400 truncate max-w-[140px] block">
                              {pos.stockName}
                            </span>
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-neutral-200">
                        {pos.shares}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-neutral-300">
                        ${pos.averageCost.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-white">
                        ${curPrice.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                        ${mktVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className={`py-3.5 px-4 text-right font-mono font-bold ${
                        isPos ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {isPos ? '+' : ''}${pnl.toFixed(2)}
                      </td>
                      <td className={`py-3.5 px-4 text-right font-mono font-bold ${
                        isPos ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {isPos ? '+' : ''}{pnlPct.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openTradeModal(pos.symbol, 'BUY')}
                            className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px] font-semibold transition-colors"
                            title="Buy more shares"
                          >
                            Buy
                          </button>
                          <button
                            onClick={() => closePaperPosition(pos.id)}
                            className="px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[10px] font-semibold transition-colors"
                            title="Close position"
                          >
                            Close
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
