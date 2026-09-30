import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { InteractiveStockChart, ChartExportHandle } from '../charts/InteractiveStockChart';
import { MarketCard } from './MarketCard';
import { MarketSentimentIndex } from './MarketSentimentIndex';
import { AiMarketCopilot } from '../chat/AiMarketCopilot';
import { AiMarketInsightCard } from './AiMarketInsightCard';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { DataFlowStream } from '../common/DataFlowStream';
import { api } from '../../services/api';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Bookmark,
  Zap,
  Sparkles,
  Layers,
  Activity,
  Globe2,
  RefreshCw,
  Plus,
  Briefcase,
  ChevronRight,
  Clock,
  ShieldCheck,
  Flame,
  BarChart2,
  Sliders,
} from 'lucide-react';
import { PredictionHorizon, TimeFrame, StockSummary } from '../../types/stock';

export const StockIntelligenceDashboard: React.FC = () => {
  const chartRef = useRef<ChartExportHandle>(null);
  const [marketIndices, setMarketIndices] = useState<any[]>([]);
  const [topGainers, setTopGainers] = useState<StockSummary[]>([]);
  const [topLosers, setTopLosers] = useState<StockSummary[]>([]);
  const [highVolume, setHighVolume] = useState<StockSummary[]>([]);
  const [activeMoverTab, setActiveMoverTab] = useState<'gainers' | 'losers' | 'volume'>('gainers');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const {
    selectedSymbol,
    setSelectedSymbol,
    selectedStock,
    stockHistory,
    currentPrediction,
    selectedHorizon,
    setSelectedHorizon,
    watchlist,
    setActivePage,
    alerts,
    livePrices,
    paperPortfolio,
    openTradeModal,
    refreshStockData,
  } = useApp();

  // Load macro indices & market movers from production backend
  useEffect(() => {
    let mounted = true;
    api
      .getMarketOverview()
      .then((data) => {
        if (!mounted) return;
        if (data?.indices) setMarketIndices(data.indices);
        if (data?.topGainers) setTopGainers(data.topGainers);
        if (data?.topLosers) setTopLosers(data.topLosers);
        if (data?.highVolume) setHighVolume(data.highVolume);
      })
      .catch((err) => console.error('Failed to load market overview', err));
    return () => {
      mounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshStockData();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Dynamic greeting based on time of day
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Portfolio metrics computation
  const portfolioMetrics = useMemo(() => {
    let holdingsVal = 0;
    paperPortfolio.positions.forEach((pos) => {
      const live = livePrices[pos.symbol];
      const curPrice =
        typeof live?.price === 'number' && !isNaN(live.price)
          ? live.price
          : typeof pos.averageEntryPrice === 'number' && !isNaN(pos.averageEntryPrice)
          ? pos.averageEntryPrice
          : (pos as any).currentPrice ?? 100;
      holdingsVal += curPrice * (pos.shares ?? 0);
    });
    const cash = typeof paperPortfolio.cashBalance === 'number' && !isNaN(paperPortfolio.cashBalance)
      ? paperPortfolio.cashBalance
      : 100000;
    const total = cash + holdingsVal;
    const initial = typeof paperPortfolio.initialCapital === 'number' && !isNaN(paperPortfolio.initialCapital)
      ? paperPortfolio.initialCapital
      : 100000;
    const totalReturn = total - initial;
    const totalReturnPct = initial > 0 ? (totalReturn / initial) * 100 : 0;
    const todayChange = holdingsVal * 0.0084;
    const todayChangePct = total > 0 ? (todayChange / total) * 100 : 0;

    return {
      totalValue: Number.isFinite(total) ? total : 0,
      todayChange: Number.isFinite(todayChange) ? todayChange : 0,
      todayChangePct: Number.isFinite(todayChangePct) ? todayChangePct : 0,
      totalReturn: Number.isFinite(totalReturn) ? totalReturn : 0,
      totalReturnPct: Number.isFinite(totalReturnPct) ? totalReturnPct : 0,
      cashBalance: Number.isFinite(cash) ? cash : 0,
      positionsCount: paperPortfolio.positions.length,
    };
  }, [paperPortfolio, livePrices]);

  // Major Indian & Global Benchmark Indices
  const majorIndices = useMemo(() => {
    const defaultCurated = [
      {
        symbol: 'NIFTY 50',
        name: 'NSE Nifty 50 Index',
        price: 24852.15,
        change: 202.4,
        pct: 0.82,
        sparkline: [24650, 24710, 24690, 24780, 24820, 24852.15],
      },
      {
        symbol: 'SENSEX',
        name: 'BSE Sensex Benchmark',
        price: 81420.5,
        change: 492.3,
        pct: 0.61,
        sparkline: [80900, 81100, 81050, 81240, 81380, 81420.5],
      },
      {
        symbol: 'BANK NIFTY',
        name: 'NSE Banking Sector Index',
        price: 52140.8,
        change: 542.1,
        pct: 1.05,
        sparkline: [51600, 51750, 51900, 51850, 52020, 52140.8],
      },
      {
        symbol: 'RELIANCE',
        name: 'Reliance Industries Ltd.',
        price: 2985.4,
        change: 27.8,
        pct: 0.94,
        sparkline: [2950, 2962, 2955, 2970, 2980, 2985.4],
      },
      {
        symbol: 'HDFCBANK',
        name: 'HDFC Bank Ltd.',
        price: 1642.5,
        change: 7.35,
        pct: 0.45,
        sparkline: [1635, 1638, 1632, 1640, 1641, 1642.5],
      },
      {
        symbol: 'TCS',
        name: 'Tata Consultancy Services',
        price: 4210.0,
        change: -13.5,
        pct: -0.32,
        sparkline: [4225, 4230, 4218, 4215, 4212, 4210.0],
      },
    ];

    return defaultCurated.map((item) => {
      const live = livePrices[item.symbol];
      const p = live?.price ?? (selectedStock?.symbol === item.symbol ? selectedStock.price : item.price);
      const c = live?.change ?? (selectedStock?.symbol === item.symbol ? selectedStock.change : item.change);
      const cp = live?.changePercent ?? (selectedStock?.symbol === item.symbol ? selectedStock.changePercent : item.pct);
      return {
        ...item,
        price: p,
        change: c,
        pct: cp,
      };
    });
  }, [livePrices, selectedStock]);

  const activeMoversList = activeMoverTab === 'gainers' 
    ? topGainers 
    : activeMoverTab === 'losers' 
    ? topLosers 
    : highVolume;

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER: GREETING & REAL-TIME TELEMETRY BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0B0F17]/90 border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-2xl backdrop-blur-xl relative overflow-hidden">
        {/* Subtle Ambient Radial Lighting */}
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono font-semibold text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE SESSION • NSE / BSE</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              India VIX: <span className="text-white font-semibold">13.45</span> (-0.42%)
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {greeting}, Trader
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
            Real-time institutional order depth, multi-horizon AI consensus projections, and automated execution guards.
          </p>
        </div>

        {/* Data Stream Conduit + Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <DataFlowStream fromLabel="L2 FEED" toLabel="ML CORE" rate="1.2M/s" />

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-slate-200 border border-white/[0.08] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
            title="Sync live quote data"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-300 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            onClick={() => openTradeModal(selectedSymbol, 'BUY')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Order</span>
          </button>
        </div>
      </div>

      {/* 2. SUMMARY METRICS ROW: Market Status, Portfolio, Today's P&L, Watchlist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Market Status Card */}
        <div className="bg-[#10141E]/95 border border-white/[0.08] rounded-xl p-4 shadow-lg space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Market Regime</span>
            <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <span>Low Volatility Expansion</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            India VIX: <span className="text-white">13.45</span> • PCR: <span className="text-emerald-400">1.18</span>
          </div>
        </div>

        {/* Portfolio Summary Card */}
        <div
          onClick={() => setActivePage('portfolio')}
          className="bg-[#10141E]/95 hover:bg-[#151B28] border border-white/[0.08] hover:border-blue-500/50 rounded-xl p-4 shadow-lg space-y-1 cursor-pointer transition-all group"
        >
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Portfolio Value</span>
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-white font-tabular">
            <AnimatedCounter value={portfolioMetrics.totalValue} prefix="₹" decimals={2} />
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Cash: ₹{portfolioMetrics.cashBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span className="text-blue-400 font-medium group-hover:translate-x-0.5 transition-transform">View →</span>
          </div>
        </div>

        {/* Today's P&L Card */}
        <div className="bg-[#10141E]/95 border border-white/[0.08] rounded-xl p-4 shadow-lg space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Today's P&L</span>
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-emerald-400 font-tabular flex items-center gap-1.5">
            <span>+<AnimatedCounter value={Math.abs(portfolioMetrics.todayChange ?? 0)} prefix="₹" decimals={2} /></span>
            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              +{(portfolioMetrics.todayChangePct ?? 0).toFixed(2)}%
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Total Return: <span className="text-emerald-400 font-semibold">+{(portfolioMetrics.totalReturnPct ?? 0).toFixed(2)}%</span>
          </div>
        </div>

        {/* Watchlist & Armed Alerts Card */}
        <div
          onClick={() => setActivePage('watchlist')}
          className="bg-[#10141E]/95 hover:bg-[#151B28] border border-white/[0.08] hover:border-purple-500/50 rounded-xl p-4 shadow-lg space-y-1 cursor-pointer transition-all group"
        >
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Watchlist & Guards</span>
            <Bookmark className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-base sm:text-lg font-bold text-white font-mono flex items-center gap-2">
            <span>{watchlist.length} Monitored</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
              Active
            </span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Guards: {alerts.filter((a) => a.status === 'ACTIVE').length} armed</span>
            <span className="text-purple-400 font-medium group-hover:translate-x-0.5 transition-transform">Manage →</span>
          </div>
        </div>
      </div>

      {/* 3. MAJOR BENCHMARKS & EQUITIES: HORIZONTAL SPARKLINE CARDS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
              Key Benchmark Indices & Active Leaders
            </h2>
            <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
              • LIVE NSE / BSE
            </span>
          </div>
          <button
            onClick={() => setActivePage('market')}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>All Markets</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {majorIndices.map((card) => (
            <MarketCard
              key={card.symbol}
              symbol={card.symbol}
              name={card.name}
              price={card.price}
              change={card.change}
              changePercent={card.pct}
              sparklineData={card.sparkline}
              isSelected={selectedSymbol === card.symbol}
              onClick={() => setSelectedSymbol(card.symbol)}
            />
          ))}
        </div>
      </div>

      {/* 4. MAIN INTERACTIVE CHART & FINANCIAL STATISTICS STAGE */}
      {selectedStock && (
        <div className="bg-[#0D121D]/95 border border-white/[0.08] rounded-2xl p-4 sm:p-6 shadow-2xl space-y-5 backdrop-blur-xl">
          {/* Chart Header Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#141B2A] border border-white/[0.1] flex items-center justify-center font-bold text-sm font-mono text-white shadow-inner shrink-0">
                {selectedStock.symbol.substring(0, 3)}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl sm:text-2xl font-extrabold font-mono text-white tracking-tight">
                    {selectedStock.symbol}
                  </h3>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                    {selectedStock.exchange}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/25">
                    {selectedStock.sector}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate max-w-sm sm:max-w-md">
                  {selectedStock.name}
                </p>
              </div>

              <div className="lg:border-l lg:border-white/[0.08] lg:pl-5">
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white font-tabular tracking-tight">
                  <AnimatedCounter value={selectedStock.price ?? 0} prefix="₹" decimals={2} />
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold font-tabular mt-0.5">
                  <span
                    className={`flex items-center gap-0.5 ${
                      (selectedStock.changePercent ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {(selectedStock.changePercent ?? 0) >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    )}
                    {(selectedStock.changePercent ?? 0) >= 0 ? '+' : ''}
                    {(selectedStock.changePercent ?? 0).toFixed(2)}%
                  </span>
                  <span className="text-slate-500">
                    (₹{Math.abs(selectedStock.change ?? 0).toFixed(2)})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => openTradeModal(selectedStock.symbol, 'BUY')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
              >
                Trade {selectedStock.symbol}
              </button>
            </div>
          </div>

          {/* D3 Interactive Stock Chart Container */}
          <div className="w-full">
            <InteractiveStockChart
              ref={chartRef}
              symbol={selectedStock.symbol}
              history={stockHistory}
              forecastPoints={currentPrediction?.forecastPoints || currentPrediction?.predictions || []}
            />
          </div>

          {/* Fundamental Statistics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-4 border-t border-white/[0.07] text-xs font-tabular">
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Prev Close</div>
              <div className="font-bold text-white font-mono mt-1">
                ₹{(selectedStock.previousClose ?? selectedStock.price ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Day High</div>
              <div className="font-bold text-emerald-400 font-mono mt-1">
                ₹{(selectedStock.dayHigh ?? selectedStock.price ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Day Low</div>
              <div className="font-bold text-rose-400 font-mono mt-1">
                ₹{(selectedStock.dayLow ?? selectedStock.price ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Volume</div>
              <div className="font-bold text-white font-mono mt-1">
                {selectedStock.volume != null ? `${(selectedStock.volume / 1e6).toFixed(1)}M` : 'N/A'}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Market Cap</div>
              <div className="font-bold text-white font-mono mt-1">
                {selectedStock.marketCap != null ? `₹${(selectedStock.marketCap / 1e9).toFixed(1)}B` : 'N/A'}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">P/E Ratio</div>
              <div className="font-bold text-white font-mono mt-1">
                {selectedStock.peRatio != null ? `${selectedStock.peRatio.toFixed(1)}x` : 'N/A'}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">52W Range</div>
              <div className="font-bold text-slate-300 font-mono mt-1 truncate">
                {selectedStock.fiftyTwoWeekLow != null && selectedStock.fiftyTwoWeekHigh != null
                  ? `₹${selectedStock.fiftyTwoWeekLow.toFixed(0)} - ₹${selectedStock.fiftyTwoWeekHigh.toFixed(0)}`
                  : 'N/A'}
              </div>
            </div>
            <div className="bg-[#121826]/80 p-2.5 rounded-xl border border-white/[0.06]">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Div Yield</div>
              <div className="font-bold text-white font-mono mt-1">
                {selectedStock.dividendYield != null
                  ? `${(selectedStock.dividendYield * 100).toFixed(2)}%`
                  : '0.00%'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. MARKET MOVERS & TRENDING ASSETS SECTION */}
      <div className="bg-[#0D121D]/95 border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-amber-400" />
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Market Movers & Institutional Flow
            </h3>
          </div>

          {/* Movers Switcher Tabs */}
          <div className="flex items-center gap-1 bg-[#121826] p-1 rounded-xl border border-white/[0.08]">
            <button
              onClick={() => setActiveMoverTab('gainers')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeMoverTab === 'gainers'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Top Gainers
            </button>
            <button
              onClick={() => setActiveMoverTab('losers')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeMoverTab === 'losers'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Top Losers
            </button>
            <button
              onClick={() => setActiveMoverTab('volume')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeMoverTab === 'volume'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Most Active
            </button>
          </div>
        </div>

        {/* Movers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {activeMoversList.slice(0, 4).map((mover) => {
            const isGain = (mover.changePercent ?? 0) >= 0;
            return (
              <div
                key={mover.symbol}
                onClick={() => setSelectedSymbol(mover.symbol)}
                className="p-3.5 rounded-xl bg-[#121826]/80 hover:bg-[#161F33] border border-white/[0.06] hover:border-white/20 transition-all cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <div className="font-bold font-mono text-white text-sm group-hover:text-blue-400 transition-colors">
                    {mover.symbol}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[120px]">
                    {mover.name}
                  </div>
                </div>

                <div className="text-right font-tabular">
                  <div className="font-mono font-bold text-white text-sm">
                    ₹{(mover.price ?? 0).toFixed(2)}
                  </div>
                  <div className={`text-[11px] font-mono font-semibold flex items-center justify-end gap-0.5 ${
                    isGain ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {isGain ? '+' : ''}{(mover.changePercent ?? 0).toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. AI INSIGHTS COMPONENT (VISUAL CONFIDENCE, TREND, MOMENTUM, VOLUME, RISK) */}
      {selectedStock && (
        <AiMarketInsightCard
          stock={selectedStock}
          prediction={currentPrediction}
          onAskCopilot={(query) => {
            setActivePage('analyst');
          }}
        />
      )}

      {/* 7. MARKET SENTIMENT & RISK GAUGE */}
      <MarketSentimentIndex />

      {/* 8. AI COPILOT INTERFACE */}
      <div className="mt-8">
        <AiMarketCopilot />
      </div>
    </div>
  );
};

export default StockIntelligenceDashboard;
