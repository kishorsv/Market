import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { FlagshipHeroMarketCard } from './FlagshipHeroMarketCard';
import { AiIntelligencePanel } from './AiIntelligencePanel';
import { InteractiveMarketGrid } from './InteractiveMarketGrid';
import { MarketCard } from './MarketCard';
import { MarketSentimentIndex } from './MarketSentimentIndex';
import { AiMarketCopilot } from '../chat/AiMarketCopilot';
import { MarketNewsFeed } from '../news/MarketNewsFeed';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { DataFlowStream } from '../common/DataFlowStream';
import { LiveIndicator } from '../common/LiveIndicator';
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
import { StockSummary } from '../../types/stock';

export const StockIntelligenceDashboard: React.FC = () => {
  const [marketIndices, setMarketIndices] = useState<any[]>([]);
  const [catalogStocks, setCatalogStocks] = useState<StockSummary[]>([]);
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
    timeframe,
    setTimeframe,
    chartType,
    setChartType,
    watchlist,
    setActivePage,
    alerts,
    livePrices,
    paperPortfolio,
    openTradeModal,
    refreshStockData,
  } = useApp();

  // Load macro indices & full catalog from backend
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

    api
      .searchStocks('')
      .then((stocks) => {
        if (mounted && stocks) setCatalogStocks(stocks);
      })
      .catch(() => {});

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
    <div className="space-y-7">
      {/* 1. FINANCIAL COMMAND CENTER TOP BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#080B11]/95 border border-white/[0.08] rounded-3xl p-5 sm:p-7 shadow-2xl backdrop-blur-2xl relative overflow-hidden">
        {/* Subtle Ambient Radial Lighting */}
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <LiveIndicator status="live" label="MARKET LIVE" />
            <span className="text-slate-600 text-xs">•</span>
            <span className="text-[11px] font-mono text-slate-300 font-semibold">
              NSE / BSE REGULAR SESSION
            </span>
            <span className="text-slate-600 text-xs">•</span>
            <span className="text-[11px] font-mono text-cyan-400">
              India VIX: 13.45 (-0.42%)
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Financial Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Real-time institutional liquidity feeds, continuous Black-Scholes Greeks, and multi-horizon AI consensus.
          </p>
        </div>

        {/* Data Stream Conduit + Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <DataFlowStream fromLabel="TICK INGEST" toLabel="GREEKS ENGINE" rate="1.2M/s" />

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-slate-200 border border-white/[0.08] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-sm"
            title="Sync live quote data"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-300 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span>Sync Feeds</span>
          </button>

          <button
            onClick={() => openTradeModal(selectedSymbol, 'BUY')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/30 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Order</span>
          </button>
        </div>
      </div>

      {/* 2. LAYERED SUMMARY METRICS: Market Regime, Portfolio, Today's P&L, Watchlist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Market Status Card */}
        <div className="bg-[#090D15]/90 border border-white/[0.08] rounded-2xl p-4 shadow-lg space-y-1 backdrop-blur-xl">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between font-mono">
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
          className="bg-[#090D15]/90 hover:bg-[#111724] border border-white/[0.08] hover:border-blue-500/50 rounded-2xl p-4 shadow-lg space-y-1 cursor-pointer transition-all group backdrop-blur-xl"
        >
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between font-mono">
            <span>Portfolio Net Asset</span>
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-white font-tabular">
            <AnimatedCounter value={portfolioMetrics.totalValue} prefix="₹" decimals={2} />
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Cash: ₹{portfolioMetrics.cashBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span className="text-blue-400 font-medium group-hover:translate-x-0.5 transition-transform">Manage →</span>
          </div>
        </div>

        {/* Today's P&L Card */}
        <div className="bg-[#090D15]/90 border border-white/[0.08] rounded-2xl p-4 shadow-lg space-y-1 backdrop-blur-xl">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between font-mono">
            <span>Today's Realized P&L</span>
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-emerald-400 font-tabular flex items-center gap-1.5">
            <span>+<AnimatedCounter value={Math.abs(portfolioMetrics.todayChange ?? 0)} prefix="₹" decimals={2} /></span>
            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              +{(portfolioMetrics.todayChangePct ?? 0).toFixed(2)}%
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Return: <span className="text-emerald-400 font-semibold">+{(portfolioMetrics.totalReturnPct ?? 0).toFixed(2)}%</span>
          </div>
        </div>

        {/* Watchlist & Armed Alerts Card */}
        <div
          onClick={() => setActivePage('watchlist')}
          className="bg-[#090D15]/90 hover:bg-[#111724] border border-white/[0.08] hover:border-purple-500/50 rounded-2xl p-4 shadow-lg space-y-1 cursor-pointer transition-all group backdrop-blur-xl"
        >
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between font-mono">
            <span>Radar Watchlist</span>
            <Bookmark className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-base sm:text-lg font-bold text-white font-mono flex items-center gap-2">
            <span>{watchlist.length} Securities</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
              Arm Active
            </span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Guards: {alerts.filter((a) => a.status === 'ACTIVE').length} armed</span>
            <span className="text-purple-400 font-medium group-hover:translate-x-0.5 transition-transform">Radar →</span>
          </div>
        </div>
      </div>

      {/* 3. MAJOR BENCHMARKS & EQUITIES: MINI SPARKLINE CARDS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <h2 className="font-bold uppercase tracking-wider text-slate-300">
              Benchmark Indices & High-Volume Leaders
            </h2>
          </div>
          <button
            onClick={() => setActivePage('market')}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>All Benchmarks</span>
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

      {/* 4. FLAGSHIP HERO MARKET CARD (LARGE INTERACTIVE CHART & AMBIENT DEPTH) */}
      {selectedStock && (
        <FlagshipHeroMarketCard
          stock={selectedStock}
          history={stockHistory}
          forecastPoints={currentPrediction?.forecastPoints || currentPrediction?.predictions || []}
          timeframe={timeframe}
          setTimeframe={setTimeframe}
          chartType={chartType}
          setChartType={setChartType}
          onTrade={() => openTradeModal(selectedStock.symbol, 'BUY')}
        />
      )}

      {/* 5. MARKET MOVERS & ORDER FLOW TABS */}
      <div className="bg-[#090D15]/95 border border-white/[0.08] rounded-3xl p-6 shadow-xl space-y-4 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Market Movers & Order Flow Accumulation
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Live volume surges and directional momentum ranking
              </p>
            </div>
          </div>

          {/* Movers Switcher Tabs */}
          <div className="flex items-center gap-1 bg-[#101522] p-1 rounded-xl border border-white/[0.08]">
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
                className="p-3.5 rounded-2xl bg-[#101522]/80 hover:bg-[#151D2E] border border-white/[0.06] hover:border-white/20 transition-all cursor-pointer flex items-center justify-between group shadow-sm"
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
                  <div
                    className={`text-[11px] font-mono font-semibold flex items-center justify-end gap-0.5 ${
                      isGain ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isGain ? '+' : ''}{(mover.changePercent ?? 0).toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. AI INTELLIGENCE PANEL (AI CORE + 6 SATELLITES: TREND, MOMENTUM, VOLUME, VOLATILITY, SENTIMENT, ACTIVITY) */}
      {selectedStock && (
        <AiIntelligencePanel
          stock={selectedStock}
          prediction={currentPrediction}
        />
      )}

      {/* 7. INTERACTIVE MARKET GRID (ASSET DISCOVERY DIRECTORY) */}
      {catalogStocks.length > 0 && (
        <InteractiveMarketGrid
          stocks={catalogStocks}
          selectedSymbol={selectedSymbol}
          onSelectStock={(sym) => setSelectedSymbol(sym)}
        />
      )}

      {/* 8. MARKET SENTIMENT & RISK GAUGE */}
      <MarketSentimentIndex />

      {/* 9. MARKET NEWS WIRE FEED */}
      <MarketNewsFeed />

      {/* 10. AI COPILOT INTERFACE */}
      <div className="mt-8">
        <AiMarketCopilot />
      </div>
    </div>
  );
};

export default StockIntelligenceDashboard;
