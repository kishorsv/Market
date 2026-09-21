import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { InteractiveStockChart, ChartExportHandle } from '../charts/InteractiveStockChart';
import { WatchlistTreemapHeatmap } from './WatchlistTreemapHeatmap';
import { MarketSectorTreemapHeatmap } from './MarketSectorTreemapHeatmap';
import { MarketSentimentGauge } from './MarketSentimentGauge';
import { PortfolioSimulator } from './PortfolioSimulator';
import { DividendYieldModule } from './DividendYieldModule';
import { ExportDataButton } from './ExportDataButton';
import {
  staggerContainer,
  fastStaggerContainer,
  cardEntrance,
  chartEntrance,
  metricCardEntrance,
} from '../../utils/motionVariants';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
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
  ChevronRight,
  Bell,
  Briefcase,
  Download,
  Save,
  Check,
  RotateCcw,
} from 'lucide-react';
import { ModelType, PredictionHorizon } from '../../types/stock';

export const StockIntelligenceDashboard: React.FC = () => {
  const chartRef = useRef<ChartExportHandle>(null);
  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);
  const [heatmapMode, setHeatmapMode] = useState<'sectors' | 'watchlist'>('sectors');
  const {
    selectedStock,
    stockHistory,
    currentPrediction,
    selectedModel,
    setSelectedModel,
    selectedHorizon,
    setSelectedHorizon,
    indicators,
    timeframe,
    chartType,
    saveChartSettings,
    resetChartSettings,
    lastSavedSettingsTime,
    hasSavedSettings,
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
    isLoadingStock,
    isLoadingPrediction,
    setActivePage,
    alerts,
    livePrices,
    openAlertModal,
    openTradeModal,
  } = useApp();

  const handleSaveSettings = () => {
    const success = saveChartSettings({
      indicators,
      timeframe,
      chartType,
      selectedModel,
      selectedHorizon,
    });
    if (success) {
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    }
  };

  if (isLoadingStock || !selectedStock) {
    return (
      <div className="py-24 text-center flex flex-col items-center justify-center gap-4 text-neutral-400">
        <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-mono">Synthesizing institutional market data & model signals...</p>
      </div>
    );
  }

  const isPositive = selectedStock.changePercent >= 0;
  const isBookmarked = isInWatchlist(selectedStock.symbol);
  const p = currentPrediction;

  const models: { id: ModelType; name: string; tag: string }[] = [
    { id: 'xgboost', name: 'XGBoost', tag: 'High Accuracy' },
    { id: 'random_forest', name: 'Random Forest', tag: 'Robust' },
    { id: 'lstm', name: 'LSTM Neural Net', tag: 'Sequential Memory' },
    { id: 'linear_regression', name: 'Linear Ridge', tag: 'Explainable' },
    { id: 'baseline', name: 'Moving Avg Baseline', tag: 'Benchmark' },
  ];

  const horizons: PredictionHorizon[] = ['1D', '7D', '14D', '30D', '90D'];

  return (
    <motion.div
      key={selectedStock.symbol}
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
      className="space-y-6"
    >
      {/* Top Header Card */}
      <motion.div
        variants={cardEntrance}
        className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl relative overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Ticker, Name, Sector, Price */}
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600/30 to-indigo-600/30 border border-blue-500/40 flex items-center justify-center font-black text-xl text-blue-400 flex-shrink-0 shadow-inner">
              {selectedStock.symbol.slice(0, 3)}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono">
                  {selectedStock.symbol}
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 font-medium">
                  {selectedStock.exchange}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                  {selectedStock.sector}
                </span>
                <button
                  onClick={() =>
                    isBookmarked
                      ? removeFromWatchlist(selectedStock.symbol)
                      : addToWatchlist(selectedStock.symbol, selectedStock.name)
                  }
                  className={`p-1.5 rounded-lg border transition-all ${
                    isBookmarked
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-neutral-800/80 border-neutral-700 text-neutral-400 hover:text-white'
                  }`}
                  title={isBookmarked ? 'In Watchlist' : 'Add to Watchlist'}
                >
                  {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                </button>

                {/* Price Alert Threshold Button */}
                <button
                  onClick={() => openAlertModal(selectedStock.symbol)}
                  className={`p-1.5 rounded-lg border transition-all flex items-center gap-1 text-xs ${
                    alerts.some((a) => a.symbol === selectedStock.symbol && a.status === 'ACTIVE')
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 shadow-sm shadow-amber-500/10'
                      : 'bg-neutral-800/80 border-neutral-700 text-neutral-400 hover:text-white'
                  }`}
                  title="Set or Manage Real-Time Price Alert"
                >
                  <Bell className="w-4 h-4" />
                  {alerts.some((a) => a.symbol === selectedStock.symbol && a.status === 'ACTIVE') && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </button>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1">{selectedStock.name}</p>

              {/* 52-Week Range Bar */}
              <div className="mt-3 flex items-center gap-3 text-xs text-neutral-400 font-mono">
                <span>52W L: ${selectedStock.fiftyTwoWeekLow.toFixed(2)}</span>
                <div className="w-28 sm:w-36 h-1.5 bg-neutral-800 rounded-full overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          ((selectedStock.price - selectedStock.fiftyTwoWeekLow) /
                            (selectedStock.fiftyTwoWeekHigh - selectedStock.fiftyTwoWeekLow || 1)) *
                            100
                        )
                      )}%`,
                    }}
                  ></div>
                </div>
                <span>52W H: ${selectedStock.fiftyTwoWeekHigh.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Right: Live Price, Change, Quick AI Outlook Badge */}
          <div className="flex flex-col lg:items-end justify-between">
            {(() => {
              const live = livePrices[selectedStock.symbol];
              const displayPrice = live?.price ?? selectedStock.price;
              const displayChangePercent = live?.changePercent ?? selectedStock.changePercent;
              const isLivePositive = displayChangePercent >= 0;
              const stockAlerts = alerts.filter((a) => a.symbol === selectedStock.symbol);

              return (
                <>
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-black text-white font-mono tracking-tight">
                      {selectedStock.currency === 'INR' ? '₹' : '$'}
                      {(displayPrice ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <div
                      className={`flex items-center gap-1 text-sm sm:text-base font-mono font-bold ${
                        isLivePositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isLivePositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span>
                        {isLivePositive ? '+' : ''}
                        {displayChangePercent.toFixed(2)}%
                      </span>
                    </div>
                  </div>

                  {/* Active Price Alert Pills */}
                  {stockAlerts.length > 0 && (
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap justify-end">
                      {stockAlerts.map((alt) => (
                        <button
                          key={alt.id}
                          onClick={() => openAlertModal(selectedStock.symbol)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-all ${
                            alt.status === 'TRIGGERED'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : alt.condition === 'ABOVE'
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-rose-500/15 text-rose-400 border-rose-500/30 hover:bg-rose-500/25'
                          }`}
                          title={`Threshold: ${alt.condition} $${alt.targetPrice} (${alt.status})`}
                        >
                          <Bell className="w-2.5 h-2.5" />
                          <span>
                            {alt.condition === 'ABOVE' ? '▲ ≥' : '▼ ≤'} ${alt.targetPrice.toFixed(2)}
                          </span>
                          <span className="text-[9px] opacity-75">[{alt.status}]</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}

            {/* Quick Outlook Pill */}
            <div className="mt-3 flex items-center gap-2">
              <div
                className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border shadow-sm ${
                  selectedStock.aiSignal.direction === 'BULLISH'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : selectedStock.aiSignal.direction === 'BEARISH'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>AI SIGNAL: {selectedStock.aiSignal.direction} ({selectedStock.aiSignal.score}/100)</span>
              </div>
              <button
                onClick={() => setActivePage('analyst')}
                className="text-xs px-2.5 py-1 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 transition-colors font-medium flex items-center gap-1"
              >
                <Brain className="w-3 h-3" />
                <span>Ask AI</span>
              </button>

              <button
                id="header-paper-trade-btn"
                onClick={() => openTradeModal(selectedStock.symbol, 'BUY')}
                className="text-xs px-3 py-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 transition-colors font-semibold flex items-center gap-1.5 shadow-sm active:scale-95"
                title={`Paper trade ${selectedStock.symbol} with simulated cash`}
              >
                <Briefcase className="w-3 h-3" />
                <span>Paper Trade</span>
              </button>

              <button
                id="header-save-settings-btn"
                onClick={handleSaveSettings}
                className={`text-xs px-3 py-1 rounded-xl border transition-all font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 ${
                  savedFeedback
                    ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border-neutral-700'
                }`}
                title="Save your preferred technical indicators and chart view state in local storage"
              >
                {savedFeedback ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Save className="w-3 h-3 text-cyan-400" />
                )}
                <span>{savedFeedback ? 'Settings Saved' : 'Save Settings'}</span>
              </button>

              <button
                id="header-download-chart-btn"
                onClick={() => chartRef.current?.downloadPNG()}
                className="text-xs px-3 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border border-neutral-700 transition-colors font-semibold flex items-center gap-1.5 shadow-sm active:scale-95"
                title={`Download high-resolution PNG image of ${selectedStock.symbol} chart`}
              >
                <Download className="w-3 h-3 text-cyan-400" />
                <span>Download Chart</span>
              </button>

              {/* Export Data (CSV / PDF) */}
              <ExportDataButton />
            </div>
          </div>
        </div>

        {/* Fundamentals Metric Cards Ribbon */}
        <motion.div
          variants={fastStaggerContainer}
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mt-6 pt-6 border-t border-neutral-800/80 text-xs"
        >
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">Market Cap</span>
            <span className="text-white font-mono font-semibold text-sm">
              ${(selectedStock.marketCap / 1e9).toFixed(2)}B
            </span>
          </motion.div>
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">P/E Ratio</span>
            <span className="text-white font-mono font-semibold text-sm">{selectedStock.peRatio.toFixed(1)}</span>
          </motion.div>
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">EPS (TTM)</span>
            <span className="text-white font-mono font-semibold text-sm">${selectedStock.eps.toFixed(2)}</span>
          </motion.div>
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">Beta (Volatility)</span>
            <span className="text-white font-mono font-semibold text-sm">{selectedStock.beta.toFixed(2)}</span>
          </motion.div>
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">Volume / Avg</span>
            <span className="text-white font-mono font-semibold text-sm">
              {(selectedStock.volume / 1e6).toFixed(1)}M / {(selectedStock.avgVolume / 1e6).toFixed(1)}M
            </span>
          </motion.div>
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">Profit Margin</span>
            <span className="text-emerald-400 font-mono font-semibold text-sm">
              {selectedStock.profitMargin}%
            </span>
          </motion.div>
          <motion.div variants={metricCardEntrance} className="bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-colors">
            <span className="text-neutral-400 text-[11px] block">Dividend Yield</span>
            <span className={`font-mono font-semibold text-sm ${selectedStock.dividendYield > 0 ? 'text-emerald-400' : 'text-neutral-400'}`}>
              {selectedStock.dividendYield > 0 ? `${selectedStock.dividendYield.toFixed(2)}%` : '0.00%'}
            </span>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* D3.js Squarified Market Heatmap (Sector Performance with Stock Drill-down & Watchlist) */}
      <motion.div variants={cardEntrance} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-neutral-400 uppercase tracking-wider">
              Heatmap Scope:
            </span>
            <div className="flex items-center bg-neutral-900/90 p-0.5 rounded-lg border border-neutral-800 text-xs font-mono">
              <button
                id="heatmap-mode-sectors-btn"
                onClick={() => setHeatmapMode('sectors')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all font-semibold ${
                  heatmapMode === 'sectors'
                    ? 'bg-cyan-500 text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Sector Performance & Drilldown</span>
              </button>
              <button
                id="heatmap-mode-watchlist-btn"
                onClick={() => setHeatmapMode('watchlist')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all font-semibold ${
                  heatmapMode === 'watchlist'
                    ? 'bg-cyan-500 text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Personal Watchlist</span>
              </button>
            </div>
          </div>

          <span className="hidden md:inline text-[11px] font-mono text-neutral-500">
            {heatmapMode === 'sectors'
              ? 'Click any sector to drill down into constituent stocks'
              : 'Real-time performance of monitored assets'}
          </span>
        </div>

        {heatmapMode === 'sectors' ? (
          <MarketSectorTreemapHeatmap />
        ) : (
          <WatchlistTreemapHeatmap />
        )}
      </motion.div>

      {/* Real-Time Market Sentiment Gauge (Fear & Greed Index) */}
      <motion.div variants={cardEntrance}>
        <MarketSentimentGauge />
      </motion.div>

      {/* Main Interactive Chart Section with Direct Download Chart Action */}
      <motion.div variants={chartEntrance} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <BarChart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                Interactive Technical Chart & Forecast Canvas
              </h2>
              <p className="text-[11px] text-neutral-400">
                Institutional D3.js engine with real-time OHLC candlestick rendering, volume profile & confidence cones
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastSavedSettingsTime && (
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Saved Preset Active</span>
                <button
                  onClick={resetChartSettings}
                  title="Reset to default chart and indicator settings"
                  className="ml-1 text-neutral-400 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3 h-3 inline" />
                </button>
              </div>
            )}

            <button
              id="save-settings-btn"
              onClick={handleSaveSettings}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-sm transition-all active:scale-95 ${
                savedFeedback
                  ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border-neutral-700'
              }`}
              title="Persist current technical indicators and chart view state in local storage"
            >
              {savedFeedback ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Save className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>{savedFeedback ? 'Settings Saved!' : 'Save Settings'}</span>
            </button>

            <button
              id="download-chart-btn"
              onClick={() => chartRef.current?.downloadPNG()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border border-neutral-700 text-xs font-semibold shadow-sm transition-all active:scale-95"
              title="Download high-resolution PNG image of current chart view"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Download Chart</span>
            </button>

            <ExportDataButton />
          </div>
        </div>

        <InteractiveStockChart
          ref={chartRef}
          history={stockHistory}
          forecastPoints={p ? p.forecastPoints : []}
          symbol={selectedStock.symbol}
          currency={selectedStock.currency}
        />
      </motion.div>

      {/* AI PREDICTION INTELLIGENCE PANEL */}
      {p && (
        <motion.div variants={cardEntrance} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Prediction Configuration & Target Metrics */}
          <div className="lg:col-span-2 space-y-6">
            {/* Control & Forecast Target Card */}
            <motion.div variants={cardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                    <Brain className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">AI Prediction Forecast Engine</h2>
                    <p className="text-xs text-neutral-400">
                      Ensemble machine learning model projections with confidence intervals
                    </p>
                  </div>
                </div>

                {/* Model Selector Pills */}
                <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 overflow-x-auto text-xs">
                  {models.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedModel(m.id)}
                      className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                        selectedModel === m.id
                          ? 'bg-blue-600 text-white font-semibold shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Horizon Selector */}
              <div className="flex items-center justify-between gap-4 bg-neutral-950/60 p-3 rounded-xl border border-neutral-800">
                <span className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-400" />
                  Forecast Horizon:
                </span>
                <div className="flex items-center gap-1.5">
                  {horizons.map((h) => (
                    <button
                      key={h}
                      onClick={() => setSelectedHorizon(h)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                        selectedHorizon === h
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                          : 'text-neutral-400 hover:text-white bg-neutral-900'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Price Forecast Box */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Target Price */}
                <motion.div variants={metricCardEntrance} className="bg-neutral-950/80 border border-neutral-800 p-4 rounded-xl space-y-1 hover:border-neutral-700 transition-colors">
                  <span className="text-xs text-neutral-400 flex items-center gap-1 font-medium">
                    <Target className="w-3.5 h-3.5 text-cyan-400" />
                    Target Price ({p.horizon})
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                    ${p.targetPrice.toFixed(2)}
                  </div>
                  <div
                    className={`text-xs font-mono font-bold flex items-center gap-1 ${
                      p.expectedReturnPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {p.expectedReturnPercent >= 0 ? '+' : ''}
                    {p.expectedReturnPercent}% expected return
                  </div>
                </motion.div>

                {/* 80% Confidence Interval */}
                <motion.div variants={metricCardEntrance} className="bg-neutral-950/80 border border-neutral-800 p-4 rounded-xl space-y-1 hover:border-neutral-700 transition-colors">
                  <span className="text-xs text-neutral-400 flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    80% Probability Interval
                  </span>
                  <div className="text-lg sm:text-xl font-bold text-neutral-200 font-mono">
                    ${p.targetPriceRange.min.toFixed(2)} - ${p.targetPriceRange.max.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-neutral-400">Standard deviation confidence cone</p>
                </motion.div>

                {/* Market Regime */}
                <motion.div variants={metricCardEntrance} className="bg-neutral-950/80 border border-neutral-800 p-4 rounded-xl space-y-1 hover:border-neutral-700 transition-colors">
                  <span className="text-xs text-neutral-400 flex items-center gap-1 font-medium">
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                    Market Regime
                  </span>
                  <div className="text-sm sm:text-base font-bold text-amber-300 truncate">
                    {p.marketRegime}
                  </div>
                  <p className="text-[11px] text-neutral-400">Classified by trend volatility ratio</p>
                </motion.div>
              </div>

              {/* Explainable AI: Feature Contributions */}
              <div className="space-y-3 pt-4 border-t border-neutral-800/80">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-neutral-200 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart className="w-4 h-4 text-blue-400" />
                    Explainable AI (XAI): Model Feature Weights
                  </h3>
                  <span className="text-[11px] text-neutral-400">SHAP / Feature Attribution</span>
                </div>

                <motion.div variants={fastStaggerContainer} className="space-y-2.5">
                  {p.featureContributions.map((fc, idx) => {
                    const isBull = fc.signal === 'BULLISH';
                    return (
                      <motion.div variants={metricCardEntrance} key={idx} className="bg-neutral-950/50 p-3 rounded-xl border border-neutral-800/80 space-y-1.5 hover:border-neutral-700 transition-colors">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">{fc.name}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">
                              {fc.category}
                            </span>
                          </div>
                          <span
                            className={`font-mono text-xs font-bold ${
                              isBull ? 'text-emerald-400' : fc.signal === 'BEARISH' ? 'text-rose-400' : 'text-neutral-400'
                            }`}
                          >
                            {isBull ? '+' : ''}
                            {(fc.contribution * 100).toFixed(0)}% contribution
                          </span>
                        </div>

                        {/* Visual contribution bar */}
                        <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isBull ? 'bg-emerald-500' : fc.signal === 'BEARISH' ? 'bg-rose-500' : 'bg-neutral-500'
                            }`}
                            style={{ width: `${fc.importance}%` }}
                          ></div>
                        </div>
                        <p className="text-[11px] text-neutral-400 leading-normal">{fc.description}</p>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Right Col: AI Summary & Risk / Anomaly Radar */}
          <div className="space-y-6">
            {/* Confidence & Uncertainty Scorecard */}
            <motion.div variants={cardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Model Confidence & Uncertainty
              </h3>

              <div className="space-y-3">
                {/* Confidence Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-400">Model Confidence</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {p.confidenceScore}% ({p.confidenceLevel})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${p.confidenceScore}%` }}
                    ></div>
                  </div>
                </div>

                {/* Uncertainty Index Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-400">Uncertainty Index</span>
                    <span className="font-mono font-bold text-amber-400">
                      {p.uncertaintyScore}% ({p.uncertaintyLevel})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${p.uncertaintyScore}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Anomaly Radar Badges */}
              <div className="pt-3 border-t border-neutral-800 space-y-2">
                <span className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  Anomaly & Risk Diagnostics:
                </span>
                {p.anomaliesDetected && p.anomaliesDetected.length > 0 ? (
                  p.anomaliesDetected.map((anom, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-neutral-300 space-y-1"
                    >
                      <div className="flex items-center justify-between font-semibold text-amber-300">
                        <span>{anom.type.replace('_', ' ')}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400">
                          {anom.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-300 leading-snug">{anom.message}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-2.5 rounded-xl bg-neutral-950/60 border border-neutral-800 text-xs text-neutral-400">
                    No abnormal volume or momentum divergences detected on the latest daily bar.
                  </div>
                )}
              </div>
            </motion.div>

            {/* AI Explanation & Narrative Drivers */}
            <motion.div variants={cardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>NEXORA AI Executive Thesis</span>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-neutral-300">
                <p className="font-semibold text-white">{p.explanation.headline}</p>
                <p>{p.explanation.summary}</p>

                <div className="space-y-1.5 pt-2">
                  <span className="font-bold text-emerald-400 block text-[11px] uppercase tracking-wider">
                    Key Bullish Catalysts:
                  </span>
                  <ul className="list-disc list-inside space-y-1 text-neutral-300 text-[11px]">
                    {p.explanation.bullishDrivers.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5 pt-2">
                  <span className="font-bold text-rose-400 block text-[11px] uppercase tracking-wider">
                    Downside Risk Factors:
                  </span>
                  <ul className="list-disc list-inside space-y-1 text-neutral-300 text-[11px]">
                    {p.explanation.bearishRisks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-2.5 rounded-lg bg-neutral-950 border border-neutral-800/80 text-[10px] text-neutral-400 italic">
                  {p.explanation.caveat}
                </div>
              </div>

              <button
                onClick={() => setActivePage('reports')}
                className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-white font-medium text-xs border border-neutral-700 flex items-center justify-center gap-2 transition-colors"
              >
                <span>Generate Full Research Report</span>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}

      {/* Dividend Yield & Income Intelligence Module */}
      <motion.div variants={cardEntrance}>
        <DividendYieldModule />
      </motion.div>

      {/* Real-time Portfolio Simulation & Paper Trading Desk */}
      <motion.div variants={cardEntrance}>
        <PortfolioSimulator />
      </motion.div>
    </motion.div>
  );
};
