import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { InteractiveStockChart, ChartExportHandle } from '../charts/InteractiveStockChart';
import { MarketCard } from './MarketCard';
import { WatchlistTreemapHeatmap } from './WatchlistTreemapHeatmap';
import { MarketSectorTreemapHeatmap } from './MarketSectorTreemapHeatmap';
import { MarketSentimentIndex } from './MarketSentimentIndex';
import { ExportDataButton } from './ExportDataButton';
import { AiMarketCopilot } from '../chat/AiMarketCopilot';
import { api } from '../../services/api';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Bookmark,
  BookmarkCheck,
  Zap,
  Sparkles,
  Layers,
  Activity,
  ShieldCheck,
  Info,
  Clock,
  Target,
  BarChart,
  Cpu,
  Bell,
  Briefcase,
  Sliders,
  DollarSign,
  Globe2,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { ModelType, PredictionHorizon, TimeFrame, ChartType } from '../../types/stock';

export const StockIntelligenceDashboard: React.FC = () => {
  const chartRef = useRef<ChartExportHandle>(null);
  const [heatmapMode, setHeatmapMode] = useState<'sectors' | 'watchlist'>('sectors');
  const [marketIndices, setMarketIndices] = useState<any[]>([]);

  const {
    selectedSymbol,
    setSelectedSymbol,
    selectedStock,
    stockHistory,
    currentPrediction,
    selectedModel,
    setSelectedModel,
    selectedHorizon,
    setSelectedHorizon,
    timeframe,
    setTimeframe,
    chartType,
    setChartType,
    indicators,
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
    isLoadingStock,
    isLoadingPrediction,
    setActivePage,
    alerts,
    livePrices,
    paperPortfolio,
    openAlertModal,
    openTradeModal,
    refreshStockData,
  } = useApp();

  // Load macro indices for the overview cards
  useEffect(() => {
    let mounted = true;
    api.getMarketOverview()
      .then((data) => {
        if (mounted && data?.indices) {
          setMarketIndices(data.indices);
        }
      })
      .catch((err) => console.error('Failed to load indices', err));
    return () => { mounted = false; };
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
      const curPrice = live?.price ?? pos.currentPrice;
      holdingsVal += curPrice * pos.shares;
    });
    const total = paperPortfolio.cashBalance + holdingsVal;
    const initial = paperPortfolio.initialCapital || 100000;
    const totalReturn = total - initial;
    const totalReturnPct = (totalReturn / initial) * 100;
    const todayChange = holdingsVal * 0.0125;
    const todayChangePct = (todayChange / (total || 1)) * 100;

    return {
      totalValue: total,
      todayChange,
      todayChangePct,
      totalReturn,
      totalReturnPct,
    };
  }, [paperPortfolio, livePrices]);

  // Major assets shown on the Command Center overview row
  const commandCards = useMemo(() => {
    const defaultCurated = [
      { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 138.25, change: 3.45, pct: 2.56 },
      { symbol: 'AAPL', name: 'Apple Inc.', price: 232.10, change: 1.85, pct: 0.80 },
      { symbol: 'MSFT', name: 'Microsoft Corp.', price: 448.50, change: -1.20, pct: -0.27 },
      { symbol: 'BTC', name: 'Bitcoin / USD', price: 68450.00, change: 1420.00, pct: 2.12 },
      { symbol: 'ETH', name: 'Ethereum / USD', price: 2640.00, change: 45.50, pct: 1.75 },
      { symbol: 'TSLA', name: 'Tesla, Inc.', price: 254.20, change: 8.30, pct: 3.37 },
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

  const isPositive = selectedStock ? selectedStock.changePercent >= 0 : true;
  const isBookmarked = selectedStock ? isInWatchlist(selectedStock.symbol) : false;

  const timeframes: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. TOP SECTION: COMMAND CENTER GREETING & STATUS TILES */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#11141e] border border-[#222738] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              US Equity & Global 24/7 Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {greeting}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Real-time market intelligence, institutional volatility regimes, and neural forecasts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refreshStockData()}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#161a27] hover:bg-[#1d2233] text-neutral-300 border border-[#262c3e] transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Refresh active ticker feed"
          >
            <RefreshCw className="w-3.5 h-3.5 text-neutral-400" />
            <span>Sync Feed</span>
          </button>

          <button
            onClick={() => openTradeModal(selectedSymbol, 'BUY')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Trade</span>
          </button>
        </div>
      </div>

      {/* COMMAND CENTER 4-COLUMN SUMMARY TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* [Global Market Status] */}
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-4 shadow-lg space-y-1">
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center justify-between">
            <span>Global Market Status</span>
            <Globe2 className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-lg font-bold text-white flex items-center gap-2">
            <span>Session Active</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          <div className="text-[11px] text-neutral-400">
            VIX: <span className="font-mono text-neutral-200">14.82</span> • Regime: <span className="text-emerald-400">Low Vol / Bull</span>
          </div>
        </div>

        {/* [Portfolio Value] */}
        <div
          onClick={() => setActivePage('portfolio')}
          className="bg-[#121520] border border-[#222738] hover:border-neutral-600 rounded-2xl p-4 shadow-lg space-y-1 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center justify-between">
            <span>Portfolio Value</span>
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white font-tabular">
            ${portfolioMetrics.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-neutral-400 flex items-center justify-between">
            <span>Cash: ${(paperPortfolio.cashBalance).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span className="text-blue-400 font-medium">View Portfolio →</span>
          </div>
        </div>

        {/* [Today's Change] */}
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-4 shadow-lg space-y-1">
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center justify-between">
            <span>Today's Change</span>
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-lg font-bold font-mono text-emerald-400 font-tabular flex items-center gap-1.5">
            <span>+${Math.abs(portfolioMetrics.todayChange).toFixed(2)}</span>
            <span className="text-xs font-semibold px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20">
              +{portfolioMetrics.todayChangePct.toFixed(2)}%
            </span>
          </div>
          <div className="text-[11px] text-neutral-400">
            Total Return: <span className="text-emerald-400 font-mono font-semibold">+{portfolioMetrics.totalReturnPct.toFixed(2)}%</span>
          </div>
        </div>

        {/* [Watchlist] */}
        <div
          onClick={() => setActivePage('watchlist')}
          className="bg-[#121520] border border-[#222738] hover:border-neutral-600 rounded-2xl p-4 shadow-lg space-y-1 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center justify-between">
            <span>Watchlist</span>
            <Bookmark className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-lg font-bold text-white font-mono flex items-center gap-2">
            <span>{watchlist.length} Securities</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 font-mono">
              Live
            </span>
          </div>
          <div className="text-[11px] text-neutral-400 flex items-center justify-between">
            <span>Active Guards: {alerts.filter((a) => a.status === 'ACTIVE').length}</span>
            <span className="text-amber-400 font-medium">Manage →</span>
          </div>
        </div>
      </div>

      {/* 2. MARKET OVERVIEW: MAJOR INDEXES & ASSETS IN COMPACT PREMIUM CARDS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-300">
              Market Overview
            </h2>
            <span className="text-[10px] text-neutral-500 font-mono">
              Select asset to analyze chart
            </span>
          </div>
          <button
            onClick={() => setActivePage('market')}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
          >
            Explore All Markets →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {commandCards.map((card) => (
            <MarketCard
              key={card.symbol}
              symbol={card.symbol}
              name={card.name}
              price={card.price}
              change={card.change}
              changePercent={card.pct}
              isSelected={selectedSymbol === card.symbol}
              onClick={() => setSelectedSymbol(card.symbol)}
            />
          ))}
        </div>
      </div>

      {/* 3. MAIN MARKET CHART SECTION */}
      {selectedStock && (
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-6 shadow-xl space-y-6">
          {/* Chart Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#202434]">
            {/* Symbol, Name, Price & Change */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center font-bold text-lg font-mono text-white flex-shrink-0">
                {selectedStock.symbol.substring(0, 3)}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-tight">
                    {selectedStock.symbol}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-neutral-800 text-neutral-300 border border-neutral-700">
                    {selectedStock.exchange}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    {selectedStock.sector}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5 truncate max-w-sm">
                  {selectedStock.name}
                </p>
              </div>

              <div className="lg:border-l lg:border-[#202434] lg:pl-4">
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white font-tabular tracking-tight">
                  ${selectedStock.price.toFixed(2)}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold font-tabular mt-0.5">
                  <span className={isPositive ? 'text-emerald-400' : 'text-rose-400'}>
                    {isPositive ? '+' : ''}${selectedStock.change.toFixed(2)} ({isPositive ? '+' : ''}{selectedStock.changePercent.toFixed(2)}%)
                  </span>
                  <span className="text-[10px] text-neutral-500 font-normal">• Realtime Live</span>
                </div>
              </div>
            </div>

            {/* Timeframe Selector & Chart Actions */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Timeframe selector: 1D 1W 1M 3M 6M 1Y 5Y */}
              <div className="flex items-center gap-1 bg-[#161a26] p-1 rounded-xl border border-[#252b3d]">
                {timeframes.map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                      timeframe === tf
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              {/* Chart type toggle */}
              <div className="flex items-center gap-1 bg-[#161a26] p-1 rounded-xl border border-[#252b3d]">
                {(['candlestick', 'area', 'line'] as ChartType[]).map((ct) => (
                  <button
                    key={ct}
                    onClick={() => setChartType(ct)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-lg capitalize transition-colors ${
                      chartType === ct
                        ? 'bg-neutral-800 text-white shadow'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {ct}
                  </button>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    isBookmarked
                      ? removeFromWatchlist(selectedStock.symbol)
                      : addToWatchlist(selectedStock.symbol, selectedStock.name)
                  }
                  className={`p-2 rounded-xl border transition-colors ${
                    isBookmarked
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:text-white'
                  }`}
                  title={isBookmarked ? 'In Watchlist' : 'Add to Watchlist'}
                >
                  <Bookmark className="w-4 h-4" />
                </button>

                <button
                  onClick={() => openAlertModal(selectedStock.symbol)}
                  className="p-2 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white transition-colors"
                  title="Create Price Alert"
                >
                  <Bell className="w-4 h-4" />
                </button>

                <button
                  onClick={() => openTradeModal(selectedStock.symbol, 'BUY')}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors shadow-md shadow-blue-600/20"
                >
                  Trade
                </button>
              </div>
            </div>
          </div>

          {/* D3 Interactive Stock Chart Engine */}
          <div className="w-full">
            <InteractiveStockChart
              ref={chartRef}
              symbol={selectedStock.symbol}
              history={stockHistory}
              forecastPoints={currentPrediction?.predictions || []}
            />
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-4 border-t border-[#202434] text-xs font-tabular">
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">Day Open</div>
              <div className="font-bold text-white font-mono mt-0.5">${selectedStock.previousClose.toFixed(2)}</div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">Day High</div>
              <div className="font-bold text-emerald-400 font-mono mt-0.5">${selectedStock.dayHigh.toFixed(2)}</div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">Day Low</div>
              <div className="font-bold text-rose-400 font-mono mt-0.5">${selectedStock.dayLow.toFixed(2)}</div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">Volume</div>
              <div className="font-bold text-white font-mono mt-0.5">
                {(selectedStock.volume / 1e6).toFixed(1)}M
              </div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">Market Cap</div>
              <div className="font-bold text-white font-mono mt-0.5">
                ${(selectedStock.marketCap / 1e9).toFixed(1)}B
              </div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">P/E Ratio</div>
              <div className="font-bold text-white font-mono mt-0.5">{selectedStock.peRatio.toFixed(1)}x</div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">52W Range</div>
              <div className="font-bold text-neutral-200 font-mono mt-0.5 truncate">
                ${selectedStock.fiftyTwoWeekLow.toFixed(0)} - ${selectedStock.fiftyTwoWeekHigh.toFixed(0)}
              </div>
            </div>
            <div className="bg-[#161a26] p-3 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase">Div Yield</div>
              <div className="font-bold text-white font-mono mt-0.5">
                {(selectedStock.dividendYield * 100).toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. MARKET SENTIMENT INDEX (FEAR & GREED VISUAL GAUGE) */}
      <MarketSentimentIndex />

      {/* 5. AI SIGNAL CONSENSUS & FORECAST MODULE */}
      {currentPrediction && selectedStock && (
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  Neural Consensus Forecast ({selectedHorizon}) — {selectedStock.symbol}
                </h4>
                <p className="text-[11px] text-neutral-400">
                  Ensemble machine learning price projections across XGBoost, LSTM, and LightGBM models
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-[#161a26] p-1 rounded-xl border border-[#252b3d]">
              {(['1D', '7D', '14D', '30D', '90D'] as PredictionHorizon[]).map((h) => (
                <button
                  key={h}
                  onClick={() => setSelectedHorizon(h)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                    selectedHorizon === h
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-tabular">
            <div className="bg-[#161a26] p-4 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase font-semibold">Model Target Price</div>
              <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 mt-1">
                ${currentPrediction.targetPrice.toFixed(2)}
              </div>
              <div className="text-[11px] text-emerald-400 font-mono mt-0.5">
                +{(((currentPrediction.targetPrice - selectedStock.price) / selectedStock.price) * 100).toFixed(2)}% expected return
              </div>
            </div>

            <div className="bg-[#161a26] p-4 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase font-semibold">Confidence Interval (80%)</div>
              <div className="text-base sm:text-lg font-bold font-mono text-white mt-1">
                ${currentPrediction.confidenceInterval.lower80.toFixed(2)} - ${currentPrediction.confidenceInterval.upper80.toFixed(2)}
              </div>
              <div className="text-[11px] text-neutral-400 mt-0.5">Statistical bound interval</div>
            </div>

            <div className="bg-[#161a26] p-4 rounded-xl border border-[#212738]">
              <div className="text-[10px] text-neutral-400 uppercase font-semibold">Signal Direction</div>
              <div className={`text-base sm:text-lg font-bold uppercase mt-1 flex items-center gap-1.5 ${
                currentPrediction.direction === 'BULLISH' ? 'text-emerald-400' : 'text-rose-400'
              }`}>
                {currentPrediction.direction === 'BULLISH' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                <span>{currentPrediction.direction}</span>
              </div>
              <div className="text-[11px] text-neutral-400 mt-0.5">Model Confidence: {currentPrediction.confidence}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Institutional AI Copilot Section */}
      <div className="mt-8">
        <AiMarketCopilot />
      </div>
    </div>
  );
};
