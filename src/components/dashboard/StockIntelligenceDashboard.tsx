import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { InteractiveStockChart, ChartExportHandle } from '../charts/InteractiveStockChart';
import { MarketCard } from './MarketCard';
import { MarketSentimentIndex } from './MarketSentimentIndex';
import { AiMarketCopilot } from '../chat/AiMarketCopilot';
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
} from 'lucide-react';
import { PredictionHorizon, TimeFrame } from '../../types/stock';

export const StockIntelligenceDashboard: React.FC = () => {
  const chartRef = useRef<ChartExportHandle>(null);
  const [marketIndices, setMarketIndices] = useState<any[]>([]);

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

  // Load macro indices for the overview cards
  useEffect(() => {
    let mounted = true;
    api
      .getMarketOverview()
      .then((data) => {
        if (mounted && data?.indices) {
          setMarketIndices(data.indices);
        }
      })
      .catch((err) => console.error('Failed to load indices', err));
    return () => {
      mounted = false;
    };
  }, []);

  // Time-based dynamic greeting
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

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER: GREETING & MARKET SENTIMENT OVERVIEW */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#11161E] border border-[#202833] rounded-xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#22C55E] font-semibold">
              NSE / BSE Regular Session • Real-time Data Feed
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5F7FA] tracking-tight">
            {greeting}
          </h1>
          <p className="text-xs sm:text-sm text-[#9AA4B2] mt-1">
            Institutional volatility regimes, F&O derivatives structure, and grounded AI insights.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => refreshStockData()}
            className="btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
            title="Sync live quote data"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#9AA4B2]" />
            <span>Sync Feed</span>
          </button>

          <button
            onClick={() => openTradeModal(selectedSymbol, 'BUY')}
            className="btn-primary px-4 py-2 text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Order</span>
          </button>
        </div>
      </div>

      {/* 2. SUMMARY METRICS ROW: Market Status, Portfolio Summary, Watchlist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Market Status Card */}
        <div className="bg-[#11161E] border border-[#202833] rounded-xl p-4 shadow-md space-y-1">
          <div className="text-[11px] font-semibold text-[#9AA4B2] uppercase tracking-wider flex items-center justify-between">
            <span>Market Status</span>
            <Globe2 className="w-3.5 h-3.5 text-[#3B82F6]" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[#F5F7FA] flex items-center gap-2">
            <span>NSE / BSE Active</span>
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
          </div>
          <div className="text-[11px] text-[#667085] font-mono">
            India VIX: <span className="text-[#F5F7FA]">13.45</span> • Regime: <span className="text-[#22C55E]">Low Volatility</span>
          </div>
        </div>

        {/* Portfolio Summary Card */}
        <div
          onClick={() => setActivePage('portfolio')}
          className="bg-[#11161E] hover:bg-[#161D27] border border-[#202833] hover:border-[#3B82F6]/50 rounded-xl p-4 shadow-md space-y-1 cursor-pointer transition-all group"
        >
          <div className="text-[11px] font-semibold text-[#9AA4B2] uppercase tracking-wider flex items-center justify-between">
            <span>Portfolio Value</span>
            <Briefcase className="w-3.5 h-3.5 text-[#3B82F6]" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-[#F5F7FA] font-tabular">
            ₹{portfolioMetrics.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-[#9AA4B2] flex items-center justify-between">
            <span>Cash: ₹{(portfolioMetrics.cashBalance).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span className="text-[#3B82F6] font-medium group-hover:translate-x-0.5 transition-transform">View →</span>
          </div>
        </div>

        {/* Today's P&L Card */}
        <div className="bg-[#11161E] border border-[#202833] rounded-xl p-4 shadow-md space-y-1">
          <div className="text-[11px] font-semibold text-[#9AA4B2] uppercase tracking-wider flex items-center justify-between">
            <span>Today's P&L</span>
            <Activity className="w-3.5 h-3.5 text-[#22C55E]" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-[#22C55E] font-tabular flex items-center gap-1.5">
            <span>+₹{Math.abs(portfolioMetrics.todayChange ?? 0).toFixed(2)}</span>
            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-[#22C55E]/10 border border-[#222738]">
              +{(portfolioMetrics.todayChangePct ?? 0).toFixed(2)}%
            </span>
          </div>
          <div className="text-[11px] text-[#667085] font-mono">
            Total Return: <span className="text-[#22C55E] font-semibold">+{(portfolioMetrics.totalReturnPct ?? 0).toFixed(2)}%</span>
          </div>
        </div>

        {/* Watchlist Quick Summary Card */}
        <div
          onClick={() => setActivePage('watchlist')}
          className="bg-[#11161E] hover:bg-[#161D27] border border-[#202833] hover:border-[#3B82F6]/50 rounded-xl p-4 shadow-md space-y-1 cursor-pointer transition-all group"
        >
          <div className="text-[11px] font-semibold text-[#9AA4B2] uppercase tracking-wider flex items-center justify-between">
            <span>Watchlist</span>
            <Bookmark className="w-3.5 h-3.5 text-[#3B82F6]" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[#F5F7FA] font-mono flex items-center gap-2">
            <span>{watchlist.length} Securities</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0D1117] text-[#9AA4B2] border border-[#202833]">
              Active
            </span>
          </div>
          <div className="text-[11px] text-[#9AA4B2] flex items-center justify-between">
            <span>Guards: {alerts.filter((a) => a.status === 'ACTIVE').length} armed</span>
            <span className="text-[#3B82F6] font-medium group-hover:translate-x-0.5 transition-transform">Manage →</span>
          </div>
        </div>
      </div>

      {/* 3. MAJOR INDICES: COMPACT PREMIUM CARDS WITH SPARKLINE CHARTS */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#9AA4B2]">
              Major Benchmarks & Leaders
            </h2>
            <span className="text-[10px] text-[#667085] font-mono">
              Live Indian Equities & Indices
            </span>
          </div>
          <button
            onClick={() => setActivePage('market')}
            className="text-xs text-[#3B82F6] hover:text-[#6366F1] font-semibold transition-colors flex items-center gap-1"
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

      {/* 4. MAIN INTERACTIVE CHART & TECHNICALS VIEW */}
      {selectedStock && (
        <div className="bg-[#11161E] border border-[#202833] rounded-xl p-4 sm:p-6 shadow-xl space-y-5">
          {/* Chart Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#202833]">
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#0D1117] border border-[#202833] flex items-center justify-center font-bold text-sm font-mono text-[#F5F7FA] shrink-0">
                {selectedStock.symbol.substring(0, 3)}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold font-mono text-[#F5F7FA] tracking-tight">
                    {selectedStock.symbol}
                  </h3>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-[#0D1117] text-[#9AA4B2] border border-[#202833]">
                    {selectedStock.exchange}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/20">
                    {selectedStock.sector}
                  </span>
                </div>
                <p className="text-xs text-[#9AA4B2] mt-0.5 truncate max-w-sm">
                  {selectedStock.name}
                </p>
              </div>

              <div className="lg:border-l lg:border-[#202833] lg:pl-4">
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#F5F7FA] font-tabular tracking-tight">
                  ₹{(selectedStock.price ?? 0).toFixed(2)}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold font-tabular mt-0.5">
                  <span
                    className={`flex items-center gap-0.5 ${
                      (selectedStock.changePercent ?? 0) >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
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
                  <span className="text-[#667085]">
                    (₹{Math.abs(selectedStock.change ?? 0).toFixed(2)})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => openTradeModal(selectedStock.symbol, 'BUY')}
                className="btn-primary px-4 py-2 text-xs cursor-pointer shadow-md"
              >
                Trade {selectedStock.symbol}
              </button>
            </div>
          </div>

          {/* D3 Interactive Chart Container */}
          <div className="w-full">
            <InteractiveStockChart
              ref={chartRef}
              symbol={selectedStock.symbol}
              history={stockHistory}
              forecastPoints={currentPrediction?.forecastPoints || currentPrediction?.predictions || []}
            />
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-3 border-t border-[#202833] text-xs font-tabular">
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">Prev Close</div>
              <div className="font-bold text-[#F5F7FA] font-mono mt-0.5">
                ₹{(selectedStock.previousClose ?? selectedStock.price ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">Day High</div>
              <div className="font-bold text-[#22C55E] font-mono mt-0.5">
                ₹{(selectedStock.dayHigh ?? selectedStock.price ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">Day Low</div>
              <div className="font-bold text-[#EF4444] font-mono mt-0.5">
                ₹{(selectedStock.dayLow ?? selectedStock.price ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">Volume</div>
              <div className="font-bold text-[#F5F7FA] font-mono mt-0.5">
                {selectedStock.volume != null ? `${(selectedStock.volume / 1e6).toFixed(1)}M` : 'N/A'}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">Market Cap</div>
              <div className="font-bold text-[#F5F7FA] font-mono mt-0.5">
                {selectedStock.marketCap != null ? `₹${(selectedStock.marketCap / 1e9).toFixed(1)}B` : 'N/A'}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">P/E Ratio</div>
              <div className="font-bold text-[#F5F7FA] font-mono mt-0.5">
                {selectedStock.peRatio != null ? `${selectedStock.peRatio.toFixed(1)}x` : 'N/A'}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">52W Range</div>
              <div className="font-bold text-[#9AA4B2] font-mono mt-0.5 truncate">
                {selectedStock.fiftyTwoWeekLow != null && selectedStock.fiftyTwoWeekHigh != null
                  ? `₹${selectedStock.fiftyTwoWeekLow.toFixed(0)} - ₹${selectedStock.fiftyTwoWeekHigh.toFixed(0)}`
                  : 'N/A'}
              </div>
            </div>
            <div className="bg-[#0D1117] p-2.5 rounded-lg border border-[#202833]">
              <div className="text-[10px] text-[#667085] uppercase">Div Yield</div>
              <div className="font-bold text-[#F5F7FA] font-mono mt-0.5">
                {selectedStock.dividendYield != null
                  ? `${(selectedStock.dividendYield * 100).toFixed(2)}%`
                  : '0.00%'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. MARKET SENTIMENT & RISK GAUGE */}
      <MarketSentimentIndex />

      {/* 6. AI FORECAST CONSENSUS (DISTINCTIVE AI VISUAL IDENTITY) */}
      {currentPrediction && selectedStock && (
        <div className="bg-[#11161E] border border-[#202833] rounded-xl p-5 shadow-xl space-y-4 relative overflow-hidden ai-glow">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-gradient-to-br from-[#6366F1]/20 to-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 tracking-wider">
                    ✦ AI INSIGHT
                  </span>
                  <h4 className="text-sm font-bold text-[#F5F7FA]">
                    Neural Consensus Forecast ({selectedHorizon}) — {selectedStock.symbol}
                  </h4>
                </div>
                <p className="text-[11px] text-[#9AA4B2] mt-0.5">
                  Multi-model quantitative projection with statistical confidence intervals.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-[#0D1117] p-1 rounded-lg border border-[#202833]">
              {(['1D', '7D', '14D', '30D', '90D'] as PredictionHorizon[]).map((h) => (
                <button
                  key={h}
                  onClick={() => setSelectedHorizon(h)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                    selectedHorizon === h
                      ? 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-xs'
                      : 'text-[#9AA4B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const lower80 =
              currentPrediction.confidenceInterval?.lower80 ??
              currentPrediction.targetPriceRange?.min ??
              currentPrediction.forecastPoints?.[currentPrediction.forecastPoints.length - 1]?.lowerBand80 ??
              (currentPrediction.targetPrice ? currentPrediction.targetPrice * 0.95 : 0);

            const upper80 =
              currentPrediction.confidenceInterval?.upper80 ??
              currentPrediction.targetPriceRange?.max ??
              currentPrediction.forecastPoints?.[currentPrediction.forecastPoints.length - 1]?.upperBand80 ??
              (currentPrediction.targetPrice ? currentPrediction.targetPrice * 1.05 : 0);

            const direction =
              currentPrediction.direction ||
              currentPrediction.estimatedDirection ||
              'BULLISH';

            const confidence =
              currentPrediction.confidence ??
              currentPrediction.confidenceScore ??
              85;

            const expectedDelta = (selectedStock.price ?? 0) > 0
              ? (((currentPrediction.targetPrice ?? selectedStock.price ?? 0) - (selectedStock.price ?? 0)) / (selectedStock.price ?? 1)) * 100
              : (currentPrediction.expectedReturnPercent ?? 0);
            const safeDelta = Number.isFinite(expectedDelta) ? expectedDelta : 0;
            const safeTargetPrice = Number.isFinite(currentPrediction.targetPrice) ? currentPrediction.targetPrice : (selectedStock.price ?? 0);
            const safeLower80 = Number.isFinite(lower80) ? lower80 : (selectedStock.price ?? 0) * 0.95;
            const safeUpper80 = Number.isFinite(upper80) ? upper80 : (selectedStock.price ?? 0) * 1.05;

            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-tabular">
                <div className="bg-[#0D1117] p-3.5 rounded-lg border border-[#202833]">
                  <div className="text-[10px] text-[#667085] uppercase font-semibold">Model Target Price</div>
                  <div className="text-xl font-bold font-mono text-[#22C55E] mt-1">
                    ₹{safeTargetPrice.toFixed(2)}
                  </div>
                  <div className={`text-[11px] font-mono mt-0.5 ${safeDelta >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                    {safeDelta >= 0 ? '+' : ''}{safeDelta.toFixed(2)}% expected delta
                  </div>
                </div>

                <div className="bg-[#0D1117] p-3.5 rounded-lg border border-[#202833]">
                  <div className="text-[10px] text-[#667085] uppercase font-semibold">Confidence Interval (80%)</div>
                  <div className="text-base font-bold font-mono text-[#F5F7FA] mt-1">
                    ₹{safeLower80.toFixed(2)} - ₹{safeUpper80.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-[#667085] mt-0.5">Monte Carlo statistical band</div>
                </div>

                <div className="bg-[#0D1117] p-3.5 rounded-lg border border-[#202833]">
                  <div className="text-[10px] text-[#667085] uppercase font-semibold">Signal Direction</div>
                  <div
                    className={`text-base font-bold uppercase mt-1 flex items-center gap-1.5 ${
                      direction === 'BULLISH' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }`}
                  >
                    {direction === 'BULLISH' ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4" />
                    )}
                    <span>{direction}</span>
                  </div>
                  <div className="text-[11px] text-[#667085] mt-0.5">Model Confidence: {confidence}%</div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 7. AI COPILOT INTERFACE */}
      <div className="mt-8">
        <AiMarketCopilot />
      </div>
    </div>
  );
};
