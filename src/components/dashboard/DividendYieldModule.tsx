import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ReferenceLine,
} from 'recharts';
import {
  DollarSign,
  TrendingUp,
  Calendar,
  ShieldCheck,
  Percent,
  PieChart as PieIcon,
  ArrowUpRight,
  BarChart3,
  Repeat,
  Sparkles,
  Clock,
  Coins,
  Briefcase,
  AlertTriangle,
  Award,
  ChevronRight,
  Info,
  Filter,
  ArrowDownRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StockSummary } from '../../types/stock';
import { api } from '../../services/api';
import {
  getAssetDividendData,
  getPortfolioDividendAggregation,
  simulateDripCompounding,
} from '../../utils/dividendCalculations';
import { TrackedAssetDividendData } from '../../types/dividend';
import { cardEntrance, fastStaggerContainer, metricCardEntrance } from '../../utils/motionVariants';

type ModuleViewMode = 'asset' | 'portfolio' | 'matrix' | 'drip';
type ChartVisualMode = 'annual_history' | 'yield_vs_price' | 'quarterly_cadence';

export const DividendYieldModule: React.FC = () => {
  const {
    selectedStock,
    setSelectedSymbol,
    watchlist,
    paperPortfolio,
    isDayTrader,
  } = useApp();

  const [activeTab, setActiveTab] = useState<ModuleViewMode>('asset');
  const [chartVisual, setChartVisual] = useState<ChartVisualMode>('annual_history');
  const [allStocks, setAllStocks] = useState<StockSummary[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  // DRIP Simulator Controls
  const [dripInitial, setDripInitial] = useState<number>(10000);
  const [dripMonthly, setDripMonthly] = useState<number>(200);
  const [dripYears, setDripYears] = useState<number>(10);
  const [dripYieldOverride, setDripYieldOverride] = useState<number | null>(null);

  // Load stocks catalog for full watchlist & peer comparison
  useEffect(() => {
    let isMounted = true;
    async function loadCatalog() {
      try {
        setIsLoadingCatalog(true);
        const data = await api.searchStocks('');
        if (isMounted && Array.isArray(data)) {
          setAllStocks(data);
        }
      } catch (err) {
        console.error('Failed to load stock catalog for dividend matrix:', err);
      } finally {
        if (isMounted) setIsLoadingCatalog(false);
      }
    }
    loadCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Current Active Asset Dividend Profile
  const currentAssetDividend = useMemo<TrackedAssetDividendData | null>(() => {
    if (!selectedStock) return null;
    const holding = paperPortfolio.positions.find(
      (p) => p.symbol.toUpperCase() === selectedStock.symbol.toUpperCase()
    );
    return getAssetDividendData(
      selectedStock,
      holding
        ? {
            shares: holding.shares,
            averageEntryPrice: holding.averageEntryPrice,
            totalCost: holding.totalCost,
          }
        : undefined
    );
  }, [selectedStock, paperPortfolio.positions]);

  // 2. Portfolio Dividend Aggregation
  const portfolioDividend = useMemo(() => {
    return getPortfolioDividendAggregation(
      paperPortfolio.positions,
      allStocks.length > 0 ? allStocks : (selectedStock ? [selectedStock] : [])
    );
  }, [paperPortfolio.positions, allStocks, selectedStock]);

  // 3. Tracked Assets Matrix (Watchlist + Portfolio + Selected + Catalog High-Yield Peers)
  const trackedAssetsList = useMemo<TrackedAssetDividendData[]>(() => {
    const symbolsMap = new Map<string, StockSummary>();

    // Add selected stock
    if (selectedStock) {
      symbolsMap.set(selectedStock.symbol.toUpperCase(), selectedStock);
    }

    // Add watchlist items
    watchlist.forEach((w) => {
      const match = allStocks.find((s) => s.symbol.toUpperCase() === w.symbol.toUpperCase());
      if (match) symbolsMap.set(match.symbol.toUpperCase(), match);
    });

    // Add portfolio positions
    paperPortfolio.positions.forEach((p) => {
      const match = allStocks.find((s) => s.symbol.toUpperCase() === p.symbol.toUpperCase());
      if (match) symbolsMap.set(match.symbol.toUpperCase(), match);
    });

    // Also include top dividend stalwarts from catalog for rich comparison
    allStocks.forEach((s) => {
      if (s.dividendYield >= 1.5 && symbolsMap.size < 16) {
        symbolsMap.set(s.symbol.toUpperCase(), s);
      }
    });

    const results: TrackedAssetDividendData[] = [];
    symbolsMap.forEach((stock) => {
      const holding = paperPortfolio.positions.find(
        (p) => p.symbol.toUpperCase() === stock.symbol.toUpperCase()
      );
      results.push(
        getAssetDividendData(
          stock,
          holding
            ? {
                shares: holding.shares,
                averageEntryPrice: holding.averageEntryPrice,
                totalCost: holding.totalCost,
              }
            : undefined
        )
      );
    });

    // Sort: dividend payers first by yield descending
    return results.sort((a, b) => b.dividendYield - a.dividendYield);
  }, [selectedStock, watchlist, paperPortfolio.positions, allStocks]);

  // 4. DRIP Simulator Curve Data
  const effectiveYieldForDrip = useMemo(() => {
    if (dripYieldOverride !== null) return dripYieldOverride;
    if (currentAssetDividend && currentAssetDividend.dividendYield > 0) {
      return currentAssetDividend.dividendYield;
    }
    return 3.5;
  }, [dripYieldOverride, currentAssetDividend]);

  const dripSimulationPoints = useMemo(() => {
    const growthRate = currentAssetDividend?.growthRate5Y || 5.5;
    return simulateDripCompounding(
      dripInitial,
      dripMonthly,
      effectiveYieldForDrip,
      growthRate,
      5.0,
      dripYears
    );
  }, [dripInitial, dripMonthly, effectiveYieldForDrip, currentAssetDividend, dripYears]);

  if (!selectedStock || !currentAssetDividend) {
    return null;
  }

  // Visual helper colors
  const cardBg = isDayTrader ? 'bg-white border-slate-200 shadow-sm' : 'bg-neutral-900 border-neutral-800 shadow-xl';
  const textMuted = isDayTrader ? 'text-slate-500' : 'text-neutral-400';
  const textBold = isDayTrader ? 'text-slate-900' : 'text-white';
  const subCardBg = isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/80 border-neutral-800/80';
  const tableHeaderBg = isDayTrader ? 'bg-slate-100 text-slate-700' : 'bg-neutral-800/70 text-neutral-300';
  const tableRowHover = isDayTrader ? 'hover:bg-slate-50' : 'hover:bg-neutral-800/50';

  // Safety badge coloring
  const getSafetyBadge = (rating: string) => {
    switch (rating) {
      case 'VERY_SAFE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'SAFE':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
      case 'BORDERLINE':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'UNSAFE':
      case 'VERY_UNSAFE':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default:
        return 'bg-neutral-800 text-neutral-400 border-neutral-700';
    }
  };

  return (
    <motion.div
      variants={cardEntrance}
      initial="hidden"
      animate="visible"
      className={`${cardBg} border rounded-2xl p-5 sm:p-7 space-y-6 relative overflow-hidden transition-colors duration-200`}
    >
      {/* 1. Header Toolbar & Perspective Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800/60 pb-5">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-blue-500/20 text-emerald-400 border border-emerald-500/30 shadow-inner flex-shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={`text-xl font-bold tracking-tight ${textBold}`}>
                Dividend Yield & Income Intelligence
              </h2>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Institutional Recharts Analytics
              </span>
            </div>
            <p className={`text-xs ${textMuted} mt-0.5`}>
              Calculated cash flow yields, dividend safety ratios, DRIP compounding models, and multi-year historical payout trends.
            </p>
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-neutral-950/60 border border-neutral-800">
          <button
            onClick={() => setActiveTab('asset')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'asset'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>{selectedStock.symbol} Profile</span>
          </button>

          <button
            onClick={() => setActiveTab('portfolio')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'portfolio'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Portfolio Desk ({portfolioDividend.dividendPayingPositionsCount} Payers)</span>
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'matrix'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Tracked Assets Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab('drip')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'drip'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>DRIP Simulator</span>
          </button>
        </div>
      </div>

      {/* 2. Top Metric Cards Ribbon */}
      {activeTab === 'asset' && (
        <motion.div
          variants={fastStaggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5"
        >
          {/* Forward Dividend Yield */}
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1 relative overflow-hidden`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
                Dividend Yield
              </span>
              <Percent className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black font-mono ${textBold}`}>
                {currentAssetDividend.dividendYield.toFixed(2)}%
              </span>
            </div>
            <p className="text-[10px] text-emerald-400 flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" />
              <span>
                {currentAssetDividend.dividendYield > 1.22
                  ? `+${(currentAssetDividend.dividendYield - 1.22).toFixed(2)}% vs S&P 500`
                  : 'Below S&P average'}
              </span>
            </p>
          </motion.div>

          {/* Annual Payout per Share */}
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
                Annual Payout
              </span>
              <DollarSign className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black font-mono ${textBold}`}>
                ${currentAssetDividend.annualDividend.toFixed(2)}
              </span>
              <span className={`text-xs ${textMuted}`}>/ sh</span>
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              ${currentAssetDividend.quarterlyPayout.toFixed(2)} / quarter ({currentAssetDividend.frequency})
            </p>
          </motion.div>

          {/* Payout Ratio & Safety */}
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
                Payout Ratio
              </span>
              <PieIcon className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black font-mono ${textBold}`}>
                {currentAssetDividend.annualDividend > 0
                  ? `${currentAssetDividend.payoutRatio.toFixed(1)}%`
                  : 'N/A'}
              </span>
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              FCF Coverage: {currentAssetDividend.fcfPayoutRatio > 0 ? `${currentAssetDividend.fcfPayoutRatio.toFixed(1)}%` : 'Clean'}
            </p>
          </motion.div>

          {/* 5-Year Dividend CAGR */}
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
                5Y Growth CAGR
              </span>
              <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black font-mono text-cyan-400`}>
                +{currentAssetDividend.growthRate5Y.toFixed(1)}%
              </span>
              <span className={`text-xs ${textMuted}`}>/ yr</span>
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              3Y CAGR: +{currentAssetDividend.growthRate3Y.toFixed(1)}%
            </p>
          </motion.div>

          {/* Consecutive Growth Streak */}
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
                Growth Streak
              </span>
              <Award className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black font-mono text-amber-400`}>
                {currentAssetDividend.consecutiveYearsGrowth}
              </span>
              <span className={`text-xs ${textMuted}`}>Years</span>
            </div>
            <p className="text-[10px] text-amber-300 truncate" title={currentAssetDividend.safety.streakTitle}>
              {currentAssetDividend.safety.streakTitle}
            </p>
          </motion.div>

          {/* Next Ex-Dividend Date */}
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
                Next Ex-Date
              </span>
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className={`text-base font-bold font-mono ${textBold}`}>
                {currentAssetDividend.annualDividend > 0
                  ? new Date(currentAssetDividend.nextExDate).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'No Schedule'}
              </span>
              {currentAssetDividend.annualDividend > 0 && (
                <span className="text-[10px] text-emerald-400 font-medium">
                  ({currentAssetDividend.daysUntilExDate}d)
                </span>
              )}
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              Pay Date: {currentAssetDividend.annualDividend > 0
                ? new Date(currentAssetDividend.nextPayDate).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })
                : 'N/A'}
            </p>
          </motion.div>
        </motion.div>
      )}

      {/* Portfolio Aggregate Top Metrics */}
      {activeTab === 'portfolio' && (
        <motion.div
          variants={fastStaggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-4 gap-3.5"
        >
          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
              Total Projected Annual Income
            </span>
            <div className="text-2xl font-black font-mono text-emerald-400">
              ${portfolioDividend.totalAnnualIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              ~${portfolioDividend.monthlyAverageIncome.toFixed(2)} average monthly cash flow
            </p>
          </motion.div>

          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
              Portfolio Weighted Yield
            </span>
            <div className="text-2xl font-black font-mono text-blue-400">
              {portfolioDividend.portfolioWeightedYield.toFixed(2)}%
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              On total position value of ${portfolioDividend.totalPortfolioValue.toLocaleString()}
            </p>
          </motion.div>

          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
              Portfolio Yield on Cost (YoC)
            </span>
            <div className="text-2xl font-black font-mono text-purple-400">
              {portfolioDividend.portfolioWeightedYieldOnCost.toFixed(2)}%
            </div>
            <p className={`text-[10px] ${textMuted}`}>
              Return on original invested capital basis
            </p>
          </motion.div>

          <motion.div variants={metricCardEntrance} className={`${subCardBg} border rounded-xl p-4 space-y-1`}>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${textMuted}`}>
              Income Assets
            </span>
            <div className={`text-2xl font-black font-mono ${textBold}`}>
              {portfolioDividend.dividendPayingPositionsCount}{' '}
              <span className={`text-xs font-normal ${textMuted}`}>
                / {portfolioDividend.totalPositionsCount} positions
              </span>
            </div>
            <p className={`text-[10px] text-emerald-400`}>
              {portfolioDividend.totalPositionsCount > 0
                ? `${Math.round((portfolioDividend.dividendPayingPositionsCount / portfolioDividend.totalPositionsCount) * 100)}% income coverage`
                : 'No paper holdings active'}
            </p>
          </motion.div>
        </motion.div>
      )}

      {/* 3. Recharts Historical Payout & Distribution Visualizations */}
      {activeTab === 'asset' && (
        <div className={`${subCardBg} border rounded-2xl p-4 sm:p-6 space-y-4`}>
          {/* Chart Header & Visual Mode Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                <h3 className={`text-sm font-bold uppercase tracking-wider ${textBold}`}>
                  {chartVisual === 'annual_history' && `${selectedStock.symbol} Multi-Year Dividend Payout & Growth Trend`}
                  {chartVisual === 'yield_vs_price' && `${selectedStock.symbol} Historical Dividend Yield vs Stock Price`}
                  {chartVisual === 'quarterly_cadence' && `${selectedStock.symbol} Quarterly Cash Payout Distributions`}
                </h3>
              </div>
              <p className={`text-xs ${textMuted} mt-0.5`}>
                {chartVisual === 'annual_history' && 'Annual cash dividend per share with YoY percentage growth bars'}
                {chartVisual === 'yield_vs_price' && 'Inverse relationship between share valuation and forward dividend yield'}
                {chartVisual === 'quarterly_cadence' && 'Step increases across quarterly pay periods'}
              </p>
            </div>

            {/* Sub-view toggles */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-neutral-900 border border-neutral-800">
              <button
                onClick={() => setChartVisual('annual_history')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  chartVisual === 'annual_history'
                    ? 'bg-blue-600 text-white font-semibold shadow'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Annual Payouts
              </button>
              <button
                onClick={() => setChartVisual('yield_vs_price')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  chartVisual === 'yield_vs_price'
                    ? 'bg-blue-600 text-white font-semibold shadow'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Yield vs Price
              </button>
              <button
                onClick={() => setChartVisual('quarterly_cadence')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  chartVisual === 'quarterly_cadence'
                    ? 'bg-blue-600 text-white font-semibold shadow'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Quarterly (8Q)
              </button>
            </div>
          </div>

          {/* Visual Canvas */}
          {currentAssetDividend.annualDividend <= 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 space-y-3 bg-neutral-950/40 rounded-xl border border-dashed border-neutral-800">
              <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Info className="w-6 h-6" />
              </div>
              <div className="max-w-md">
                <h4 className={`text-sm font-bold ${textBold}`}>{selectedStock.symbol} Does Not Currently Pay a Regular Dividend</h4>
                <p className={`text-xs ${textMuted} mt-1`}>
                  Companies like {selectedStock.symbol} typically reinvest 100% of generated free cash flow into research & development, capital expenditures, or opportunistic share repurchases.
                </p>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className="text-xs text-neutral-400">Explore dividend payers:</span>
                  {['CVX', 'XOM', 'JPM', 'NEE', 'CAT'].map((sym) => (
                    <button
                      key={sym}
                      onClick={() => setSelectedSymbol(sym)}
                      className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-xs font-mono font-bold"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                {chartVisual === 'annual_history' ? (
                  <ComposedChart
                    data={currentAssetDividend.annualHistory}
                    margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={isDayTrader ? '#e2e8f0' : '#262626'} />
                    <XAxis
                      dataKey="year"
                      stroke={isDayTrader ? '#64748b' : '#737373'}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      yAxisId="left"
                      orientation="left"
                      stroke={isDayTrader ? '#64748b' : '#737373'}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => `$${val}`}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      stroke="#06b6d4"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDayTrader ? '#ffffff' : '#171717',
                        borderColor: isDayTrader ? '#cbd5e1' : '#404040',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.4)',
                      }}
                      formatter={(value: any, name: string) => {
                        if (name === 'Dividend Payout ($/sh)') return [`$${Number(value).toFixed(2)}`, name];
                        if (name === 'YoY Growth (%)') return [`${Number(value).toFixed(1)}%`, name];
                        return [value, name];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="totalPayout"
                      name="Dividend Payout ($/sh)"
                      fill="#3b82f6"
                      radius={[6, 6, 0, 0]}
                    >
                      {currentAssetDividend.annualHistory.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={index === currentAssetDividend.annualHistory.length - 1 ? '#10b981' : '#3b82f6'}
                        />
                      ))}
                    </Bar>
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="yoyGrowthPercent"
                      name="YoY Growth (%)"
                      stroke="#06b6d4"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#06b6d4' }}
                    />
                  </ComposedChart>
                ) : chartVisual === 'yield_vs_price' ? (
                  <ComposedChart
                    data={currentAssetDividend.annualHistory}
                    margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={isDayTrader ? '#e2e8f0' : '#262626'} />
                    <XAxis
                      dataKey="year"
                      stroke={isDayTrader ? '#64748b' : '#737373'}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      yAxisId="price"
                      orientation="left"
                      stroke={isDayTrader ? '#64748b' : '#737373'}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => `$${val}`}
                    />
                    <YAxis
                      yAxisId="yield"
                      orientation="right"
                      stroke="#10b981"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDayTrader ? '#ffffff' : '#171717',
                        borderColor: isDayTrader ? '#cbd5e1' : '#404040',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      formatter={(value: any, name: string) => {
                        if (name === 'Average Price') return [`$${Number(value).toFixed(2)}`, name];
                        if (name === 'Dividend Yield') return [`${Number(value).toFixed(2)}%`, name];
                        return [value, name];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Area
                      yAxisId="price"
                      type="monotone"
                      dataKey="averageStockPrice"
                      name="Average Price"
                      fill="#3b82f6"
                      fillOpacity={0.15}
                      stroke="#3b82f6"
                      strokeWidth={2}
                    />
                    <Line
                      yAxisId="yield"
                      type="monotone"
                      dataKey="averageYield"
                      name="Dividend Yield"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#10b981' }}
                    />
                  </ComposedChart>
                ) : (
                  <BarChart
                    data={currentAssetDividend.quarterlyHistory}
                    margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={isDayTrader ? '#e2e8f0' : '#262626'} />
                    <XAxis
                      dataKey="period"
                      stroke={isDayTrader ? '#64748b' : '#737373'}
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis
                      stroke={isDayTrader ? '#64748b' : '#737373'}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => `$${val}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDayTrader ? '#ffffff' : '#171717',
                        borderColor: isDayTrader ? '#cbd5e1' : '#404040',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      formatter={(val: any) => [`$${Number(val).toFixed(3)} per share`, 'Quarterly Dividend']}
                    />
                    <Bar
                      dataKey="amount"
                      name="Quarterly Distribution ($)"
                      fill="#8b5cf6"
                      radius={[6, 6, 0, 0]}
                    >
                      {currentAssetDividend.quarterlyHistory.map((entry, index) => (
                        <Cell
                          key={`qcell-${index}`}
                          fill={index >= currentAssetDividend.quarterlyHistory.length - 2 ? '#10b981' : '#8b5cf6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}

          {/* Dividend Safety & Financial Health Card */}
          {currentAssetDividend.annualDividend > 0 && (
            <div className="pt-4 border-t border-neutral-800/60 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5 md:col-span-1">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${textMuted}`}>Dividend Safety Score</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${getSafetyBadge(currentAssetDividend.safety.rating)}`}>
                    {currentAssetDividend.safety.rating.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-3xl font-black font-mono ${textBold}`}>
                    {currentAssetDividend.safety.score}
                    <span className="text-xs text-neutral-400 font-normal"> / 100</span>
                  </span>
                </div>
                <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      currentAssetDividend.safety.score >= 80
                        ? 'bg-emerald-500'
                        : currentAssetDividend.safety.score >= 60
                        ? 'bg-teal-500'
                        : currentAssetDividend.safety.score >= 40
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${currentAssetDividend.safety.score}%` }}
                  />
                </div>
                <p className={`text-[11px] ${textMuted} leading-relaxed pt-1`}>
                  {currentAssetDividend.safety.verdict}
                </p>
              </div>

              {/* Strengths & Bullet points */}
              <div className="space-y-1.5 md:col-span-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                  Supportive Drivers
                </span>
                <ul className="space-y-1 text-xs text-neutral-300">
                  {currentAssetDividend.safety.strengths.slice(0, 3).map((s, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span className="text-[11px] leading-tight">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Downside Sensitivities */}
              <div className="space-y-1.5 md:col-span-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block">
                  Risk Factors & Coverage
                </span>
                <ul className="space-y-1 text-xs text-neutral-300">
                  {currentAssetDividend.safety.risks.slice(0, 3).map((r, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <span className="text-[11px] leading-tight">{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Portfolio Monthly Cash Flow Stream Calendar */}
      {activeTab === 'portfolio' && (
        <div className={`${subCardBg} border rounded-2xl p-4 sm:p-6 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <h3 className={`text-sm font-bold uppercase tracking-wider ${textBold}`}>
                  Projected 12-Month Dividend Income Stream (Recharts Monthly Distribution)
                </h3>
              </div>
              <p className={`text-xs ${textMuted} mt-0.5`}>
                Estimated month-by-month cash dividend distribution across paper portfolio holdings
              </p>
            </div>
            <div className="text-right">
              <span className={`text-xs ${textMuted}`}>Annualized Cash Flow:</span>
              <span className="text-sm font-bold text-emerald-400 font-mono ml-1.5">
                ${portfolioDividend.totalAnnualIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={portfolioDividend.monthlyCashFlow}
                margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isDayTrader ? '#e2e8f0' : '#262626'} />
                <XAxis
                  dataKey="month"
                  stroke={isDayTrader ? '#64748b' : '#737373'}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  stroke={isDayTrader ? '#64748b' : '#737373'}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDayTrader ? '#ffffff' : '#171717',
                    borderColor: isDayTrader ? '#cbd5e1' : '#404040',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  formatter={(val: any, name: string, item: any) => {
                    const payers = item.payload.payers || [];
                    const payerList = payers.map((p: any) => `${p.symbol}: $${p.amount}`).join(', ');
                    return [
                      `$${Number(val).toFixed(2)}${payerList ? ` (${payerList})` : ''}`,
                      'Dividend Cash Flow',
                    ];
                  }}
                />
                <Bar
                  dataKey="amount"
                  name="Monthly Cash Flow ($)"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                >
                  {portfolioDividend.monthlyCashFlow.map((entry, index) => (
                    <Cell
                      key={`mcell-${index}`}
                      fill={entry.amount > 0 ? '#10b981' : (isDayTrader ? '#cbd5e1' : '#404040')}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* DRIP Compounding Wealth Simulator */}
      {activeTab === 'drip' && (
        <div className={`${subCardBg} border rounded-2xl p-4 sm:p-6 space-y-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-purple-400" />
                <h3 className={`text-sm font-bold uppercase tracking-wider ${textBold}`}>
                  DRIP (Dividend Reinvestment Plan) Compounding Simulator
                </h3>
              </div>
              <p className={`text-xs ${textMuted} mt-0.5`}>
                Simulating {dripYears}-year wealth acceleration comparing automatic reinvestment against receiving cash
              </p>
            </div>

            {/* Quick Presets */}
            <div className="flex items-center gap-2">
              <span className={`text-xs ${textMuted}`}>Yield Benchmark:</span>
              <button
                onClick={() => setDripYieldOverride(currentAssetDividend.dividendYield || 3.5)}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  dripYieldOverride === null || dripYieldOverride === currentAssetDividend.dividendYield
                    ? 'bg-purple-600 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {selectedStock.symbol} ({currentAssetDividend.dividendYield > 0 ? `${currentAssetDividend.dividendYield}%` : '3.5%'})
              </button>
              <button
                onClick={() => setDripYieldOverride(4.5)}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  dripYieldOverride === 4.5 ? 'bg-purple-600 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                High-Yield (4.5%)
              </button>
            </div>
          </div>

          {/* Interactive Parameters Slider Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-neutral-900 border border-neutral-800">
            {/* Initial Capital */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className={textMuted}>Initial Capital</span>
                <span className={`font-mono font-bold ${textBold}`}>${dripInitial.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="1000"
                max="100000"
                step="1000"
                value={dripInitial}
                onChange={(e) => setDripInitial(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            {/* Monthly Addition */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className={textMuted}>Monthly Contribution</span>
                <span className={`font-mono font-bold ${textBold}`}>${dripMonthly.toLocaleString()}/mo</span>
              </div>
              <input
                type="range"
                min="0"
                max="2500"
                step="50"
                value={dripMonthly}
                onChange={(e) => setDripMonthly(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            {/* Horizon (Years) */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className={textMuted}>Investment Horizon</span>
                <span className={`font-mono font-bold ${textBold}`}>{dripYears} Years</span>
              </div>
              <input
                type="range"
                min="3"
                max="20"
                step="1"
                value={dripYears}
                onChange={(e) => setDripYears(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Recharts Area Chart comparing With DRIP vs Without DRIP */}
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dripSimulationPoints}
                margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="dripGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="noDripGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDayTrader ? '#e2e8f0' : '#262626'} />
                <XAxis
                  dataKey="year"
                  stroke={isDayTrader ? '#64748b' : '#737373'}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val) => `Yr ${val}`}
                />
                <YAxis
                  stroke={isDayTrader ? '#64748b' : '#737373'}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDayTrader ? '#ffffff' : '#171717',
                    borderColor: isDayTrader ? '#cbd5e1' : '#404040',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  formatter={(val: any, name: string) => [
                    `$${Number(val).toLocaleString()}`,
                    name,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="portfolioValueWithDrip"
                  name="With Reinvested Dividends (DRIP)"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#dripGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="portfolioValueWithoutDrip"
                  name="Dividends Taken as Cash (No DRIP)"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fillOpacity={1}
                  fill="url(#noDripGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="totalContributedCapital"
                  name="Total Contributed Capital"
                  stroke="#64748b"
                  strokeWidth={1.5}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Outcome Summary Callout */}
          {dripSimulationPoints.length > 0 && (
            <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-purple-400 uppercase tracking-wider block">
                  Compounding Dividend Acceleration Effect
                </span>
                <p className="text-xs text-neutral-300 mt-1">
                  At Year {dripYears}, DRIP generates an estimated{' '}
                  <strong className="text-white font-mono">
                    $
                    {(
                      dripSimulationPoints[dripSimulationPoints.length - 1].portfolioValueWithDrip -
                      dripSimulationPoints[dripSimulationPoints.length - 1].portfolioValueWithoutDrip
                    ).toLocaleString()}
                  </strong>{' '}
                  in additional wealth, producing{' '}
                  <strong className="text-emerald-400 font-mono">
                    $
                    {dripSimulationPoints[
                      dripSimulationPoints.length - 1
                    ].annualDividendIncomeWithDrip.toLocaleString()}
                    /yr
                  </strong>{' '}
                  in passive annual income.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 block uppercase">Year {dripYears} Value (DRIP)</span>
                  <span className="text-lg font-black font-mono text-purple-400">
                    ${dripSimulationPoints[dripSimulationPoints.length - 1].portfolioValueWithDrip.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Tracked Assets Matrix & Yield on Cost (YoC) Table */}
      <div className={`${subCardBg} border rounded-2xl p-4 sm:p-6 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-blue-400" />
              <h3 className={`text-sm font-bold uppercase tracking-wider ${textBold}`}>
                Tracked Assets Dividend Comparison & Yield on Cost (YoC)
              </h3>
            </div>
            <p className={`text-xs ${textMuted} mt-0.5`}>
              Ranked yields, payout safety scores, and annual income potential for watchlist & portfolio holdings
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-xs ${textMuted}`}>
              Showing {trackedAssetsList.length} Tracked Assets
            </span>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto rounded-xl border border-neutral-800/80">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className={tableHeaderBg}>
                <th className="py-2.5 px-3 font-semibold">Asset</th>
                <th className="py-2.5 px-3 font-semibold text-right">Price</th>
                <th className="py-2.5 px-3 font-semibold text-right">Dividend Yield</th>
                <th className="py-2.5 px-3 font-semibold text-right">Annual Payout</th>
                <th className="py-2.5 px-3 font-semibold text-right">Shares Held</th>
                <th className="py-2.5 px-3 font-semibold text-right">Annual Income</th>
                <th className="py-2.5 px-3 font-semibold text-right">Yield on Cost</th>
                <th className="py-2.5 px-3 font-semibold text-center">Safety Rating</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {trackedAssetsList.map((asset) => {
                const isCurrent = asset.symbol.toUpperCase() === selectedStock.symbol.toUpperCase();
                return (
                  <tr
                    key={asset.symbol}
                    className={`${tableRowHover} transition-colors ${
                      isCurrent ? 'bg-blue-500/10 font-medium' : ''
                    }`}
                  >
                    {/* Symbol & Name */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedSymbol(asset.symbol)}
                          className="font-mono font-bold text-white hover:text-blue-400 text-sm flex items-center gap-1"
                        >
                          <span>{asset.symbol}</span>
                          {isCurrent && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500/30 text-blue-300 font-sans font-normal">
                              Active
                            </span>
                          )}
                        </button>
                      </div>
                      <span className={`text-[11px] ${textMuted} truncate block max-w-[160px]`}>
                        {asset.name}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-3 px-3 text-right font-mono font-medium">
                      ${asset.currentPrice.toFixed(2)}
                    </td>

                    {/* Dividend Yield */}
                    <td className="py-3 px-3 text-right">
                      {asset.dividendYield > 0 ? (
                        <span
                          className={`font-mono font-bold text-sm px-2 py-0.5 rounded ${
                            asset.dividendYield >= 3.0
                              ? 'text-emerald-400 bg-emerald-500/10'
                              : asset.dividendYield >= 1.5
                              ? 'text-blue-400 bg-blue-500/10'
                              : 'text-neutral-300 bg-neutral-800'
                          }`}
                        >
                          {asset.dividendYield.toFixed(2)}%
                        </span>
                      ) : (
                        <span className={`text-[11px] ${textMuted} italic`}>0.00%</span>
                      )}
                    </td>

                    {/* Annual Payout per Share */}
                    <td className="py-3 px-3 text-right font-mono text-neutral-300">
                      {asset.annualDividend > 0 ? `$${asset.annualDividend.toFixed(2)}` : '—'}
                    </td>

                    {/* Shares Held */}
                    <td className="py-3 px-3 text-right font-mono">
                      {asset.sharesHeld && asset.sharesHeld > 0 ? (
                        <span className="text-white font-bold">{asset.sharesHeld}</span>
                      ) : (
                        <span className={`${textMuted}`}>—</span>
                      )}
                    </td>

                    {/* Annual Projected Income */}
                    <td className="py-3 px-3 text-right font-mono">
                      {asset.annualIncome && asset.annualIncome > 0 ? (
                        <span className="text-emerald-400 font-bold">
                          ${asset.annualIncome.toFixed(2)}
                        </span>
                      ) : (
                        <span className={`${textMuted}`}>—</span>
                      )}
                    </td>

                    {/* Yield on Cost */}
                    <td className="py-3 px-3 text-right font-mono">
                      {asset.yieldOnCost ? (
                        <span className="text-purple-400 font-bold">
                          {asset.yieldOnCost.toFixed(2)}%
                        </span>
                      ) : (
                        <span className={`${textMuted}`}>—</span>
                      )}
                    </td>

                    {/* Safety Rating */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${getSafetyBadge(
                          asset.safety.rating
                        )}`}
                      >
                        {asset.safety.score}/100 {asset.safety.rating.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Action button */}
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => {
                          setSelectedSymbol(asset.symbol);
                          setActiveTab('asset');
                        }}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs transition-colors inline-flex items-center gap-1"
                      >
                        <span>Analyze</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};
