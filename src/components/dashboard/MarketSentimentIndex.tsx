import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';
import {
  FearAndGreedData,
  FearGreedClassification,
  FearAndGreedHistoricalPoint,
} from '../../types/stock';
import {
  Gauge,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Compass,
  ShieldAlert,
  Info,
  Calendar,
  Zap,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  HelpCircle,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

interface MarketSentimentIndexProps {
  className?: string;
  compact?: boolean;
}

export const MarketSentimentIndex: React.FC<MarketSentimentIndexProps> = ({
  className = '',
  compact = false,
}) => {
  const [data, setData] = useState<FearAndGreedData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [trendRange, setTrendRange] = useState<'7D' | '14D' | '30D'>('30D');
  const [hoveredPoint, setHoveredPoint] = useState<FearAndGreedHistoricalPoint | null>(null);
  const [showMethodology, setShowMethodology] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'drivers' | 'trend'>('overview');

  const fetchSentiment = async (force: boolean = false) => {
    if (force) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const res = await api.getFearAndGreedIndex(force);
      setData(res);
    } catch (err: any) {
      console.error('Error loading Fear & Greed index:', err);
      setError(err?.message || 'Unable to fetch real-time sentiment data');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSentiment(false);
  }, []);

  // Helper color configurations for 5 tiers
  const getClassificationColor = (rating: FearGreedClassification | string) => {
    switch (rating) {
      case 'Extreme Fear':
        return {
          text: 'text-rose-400',
          bg: 'bg-rose-500/10',
          border: 'border-rose-500/30',
          badge: 'bg-rose-500 text-white',
          hex: '#f43f5e',
          glow: 'rgba(244, 63, 94, 0.35)',
          name: 'Extreme Fear',
        };
      case 'Fear':
        return {
          text: 'text-orange-400',
          bg: 'bg-orange-500/10',
          border: 'border-orange-500/30',
          badge: 'bg-orange-500 text-white',
          hex: '#fb923c',
          glow: 'rgba(251, 146, 60, 0.35)',
          name: 'Fear',
        };
      case 'Neutral':
        return {
          text: 'text-amber-400',
          bg: 'bg-amber-500/10',
          border: 'border-amber-500/30',
          badge: 'bg-amber-500 text-neutral-950 font-bold',
          hex: '#fbbf24',
          glow: 'rgba(251, 191, 36, 0.35)',
          name: 'Neutral',
        };
      case 'Greed':
        return {
          text: 'text-lime-400',
          bg: 'bg-lime-500/10',
          border: 'border-lime-500/30',
          badge: 'bg-lime-500 text-neutral-950 font-bold',
          hex: '#a3e635',
          glow: 'rgba(163, 230, 53, 0.35)',
          name: 'Greed',
        };
      case 'Extreme Greed':
      default:
        return {
          text: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
          border: 'border-emerald-500/30',
          badge: 'bg-emerald-500 text-neutral-950 font-bold',
          hex: '#10b981',
          glow: 'rgba(16, 185, 129, 0.35)',
          name: 'Extreme Greed',
        };
    }
  };

  // Sparkline calculations
  const sliceCount = trendRange === '7D' ? 7 : trendRange === '14D' ? 14 : 30;
  const trendPoints = useMemo(() => {
    return (data?.historicalData || []).slice(-sliceCount);
  }, [data, sliceCount]);

  const avgHistoricalScore = useMemo(() => {
    if (!trendPoints.length) return 50;
    const sum = trendPoints.reduce((acc, p) => acc + p.score, 0);
    return Math.round(sum / trendPoints.length);
  }, [trendPoints]);

  if (isLoading && !data) {
    return (
      <div
        id="market-sentiment-index-loading"
        className={`bg-[#11141e] border border-[#222738] rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-4 shadow-xl ${className}`}
      >
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div className="space-y-1">
          <p className="text-base font-semibold text-white">Loading Market Sentiment Index...</p>
          <p className="text-xs text-neutral-400 font-mono">
            Synthesizing Fear & Greed indicators, momentum oscillators, and option put/call ratios
          </p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div
        id="market-sentiment-index-error"
        className={`bg-[#11141e] border border-rose-900/50 rounded-2xl p-6 text-center space-y-4 shadow-xl ${className}`}
      >
        <div className="flex items-center justify-center gap-2 text-rose-400">
          <ShieldAlert className="w-5 h-5" />
          <span className="text-base font-bold">Failed to load Market Sentiment Index</span>
        </div>
        <p className="text-xs text-neutral-400 max-w-md mx-auto">{error}</p>
        <button
          id="btn-retry-sentiment-index"
          onClick={() => fetchSentiment(true)}
          className="px-4 py-2 rounded-xl bg-[#161a27] hover:bg-[#1f2438] text-white text-xs font-semibold border border-neutral-700 inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  if (!data) return null;

  const currentTheme = getClassificationColor(data.rating);
  const clampedScore = Math.max(0, Math.min(100, data.score));

  // Gauge needle rotation:
  // Angle spans from -90deg (0 score / Extreme Fear on left)
  // to 0deg (50 score / Neutral top)
  // to +90deg (100 score / Extreme Greed on right)
  const needleAngle = (clampedScore / 100) * 180 - 90;

  // Deltas vs historical benchmarks
  const prevCloseDiff = data.score - data.previousClose;
  const weekDiff = data.score - data.oneWeekAgo;
  const monthDiff = data.score - data.oneMonthAgo;
  const yearDiff = data.score - data.oneYearAgo;

  // Sparkline coordinates
  const svgWidth = 500;
  const svgHeight = 120;
  const paddingX = 20;
  const paddingY = 15;

  const getSparklinePath = () => {
    if (trendPoints.length < 2) return '';
    const minScore = 0;
    const maxScore = 100;

    return trendPoints
      .map((pt, i) => {
        const x = paddingX + (i / (trendPoints.length - 1)) * (svgWidth - 2 * paddingX);
        const y =
          svgHeight -
          paddingY -
          ((pt.score - minScore) / (maxScore - minScore)) * (svgHeight - 2 * paddingY);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const getSparklineArea = () => {
    const linePath = getSparklinePath();
    if (!linePath) return '';
    const lastX = svgWidth - paddingX;
    const firstX = paddingX;
    const bottomY = svgHeight - paddingY;
    return `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  return (
    <div
      id="market-sentiment-index"
      className={`bg-[#11141e] border border-[#222738] rounded-2xl shadow-xl overflow-hidden transition-all duration-200 ${className}`}
    >
      {/* Header Bar */}
      <div className="p-5 sm:p-6 border-b border-[#202434] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner">
              <Gauge className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Market Sentiment Index</h2>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE FEED</span>
            </div>
            <button
              onClick={() => setShowMethodology(!showMethodology)}
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              title="Methodology & details"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-neutral-400">
            Real-time Fear & Greed index synthesized from multi-factor volatility, market momentum, and institutional positioning.
          </p>
        </div>

        {/* Refresh & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[11px] text-neutral-400 block font-mono">
              {data.timeUntilNextUpdate || 'Real-time sync'}
            </span>
            <span className="text-[10px] text-neutral-500">
              Updated: {new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <button
            id="btn-refresh-market-sentiment-index"
            onClick={() => fetchSentiment(true)}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-[#161a27] hover:bg-[#1e2335] text-white text-xs font-semibold border border-[#262c3e] flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            title="Fetch latest Fear & Greed index"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : 'text-neutral-400'}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Methodology Accordion */}
      {showMethodology && (
        <div className="px-6 py-4 bg-[#141824] border-b border-[#222738] text-xs text-neutral-300 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-400" />
              How the Fear & Greed Index is Calculated
            </span>
            <button
              onClick={() => setShowMethodology(false)}
              className="text-[11px] text-neutral-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <p className="leading-relaxed text-neutral-400">
            The Fear and Greed Index tracks market psychology from 0 (Extreme Fear) to 100 (Extreme Greed). Extreme fear indicates investors are overly worried (potential buying opportunity), while extreme greed indicates market overheating (potential pullback risk).
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 text-[11px] font-mono">
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300">
              0–24: Extreme Fear
            </div>
            <div className="p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-300">
              25–44: Fear
            </div>
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300">
              45–55: Neutral
            </div>
            <div className="p-2 rounded-lg bg-lime-500/10 border border-lime-500/20 text-lime-300">
              56–75: Greed
            </div>
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
              76–100: Extreme Greed
            </div>
          </div>
        </div>
      )}

      {/* Main Content Body */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Semicircular Gauge Chart (5 cols) */}
        <div className="lg:col-span-5 bg-[#0e111a] border border-[#1e2333] rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-between space-y-6">
          <div className="w-full flex items-center justify-between text-xs text-neutral-400 pb-2 border-b border-[#1e2333]">
            <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-blue-400" />
              Macro Positioning Gauge
            </span>
            <span className="font-mono text-[11px] text-neutral-400">Scale: 0 — 100</span>
          </div>

          {/* SVG Visual Semicircle Speedometer Gauge */}
          <div className="relative w-full max-w-[320px] aspect-[2/1.3] flex flex-col items-center justify-end">
            <svg
              viewBox="0 0 240 140"
              className="w-full h-full overflow-visible drop-shadow-md"
            >
              <defs>
                {/* Arc Gradient across the 5 Sentiment Zones */}
                <linearGradient id="sentimentGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="25%" stopColor="#fb923c" />
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="75%" stopColor="#a3e635" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>

                <filter id="gaugeNeedleShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.7" />
                </filter>
              </defs>

              {/* Background Arc Track */}
              <path
                d="M 25 125 A 95 95 0 0 1 215 125"
                fill="none"
                stroke="#1c202e"
                strokeWidth="18"
                strokeLinecap="round"
              />

              {/* Segmented Gradient Glow Arc */}
              <path
                d="M 25 125 A 95 95 0 0 1 215 125"
                fill="none"
                stroke="url(#sentimentGaugeGrad)"
                strokeWidth="15"
                strokeLinecap="round"
                opacity="0.9"
              />

              {/* Tick Mark Lines & Numeric Labels */}
              <text x="25" y="139" fill="#71717a" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                0
              </text>
              <text x="65" y="55" fill="#71717a" fontSize="8" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                25
              </text>
              <text x="120" y="24" fill="#71717a" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                50
              </text>
              <text x="175" y="55" fill="#71717a" fontSize="8" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                75
              </text>
              <text x="215" y="139" fill="#71717a" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                100
              </text>

              {/* Animated Needle */}
              <g
                transform={`rotate(${needleAngle}, 120, 125)`}
                filter="url(#gaugeNeedleShadow)"
                className="transition-transform duration-700 ease-out"
              >
                {/* Needle body */}
                <polygon
                  points="117,125 123,125 121,38 119,38"
                  fill="#ffffff"
                />
                {/* Needle Tip Accent with current theme color */}
                <polygon
                  points="119,38 121,38 120,30"
                  fill={currentTheme.hex}
                />
              </g>

              {/* Center Pivot Dial */}
              <circle cx="120" cy="125" r="9" fill="#141824" stroke="#2c3347" strokeWidth="2.5" />
              <circle cx="120" cy="125" r="4" fill={currentTheme.hex} />
            </svg>

            {/* Numeric Score and Rating Badge */}
            <div className="text-center mt-2 space-y-1">
              <div className="flex items-baseline justify-center gap-1 font-tabular">
                <span className="text-4xl sm:text-5xl font-black text-white font-mono tracking-tight">
                  {data.score}
                </span>
                <span className="text-xs text-neutral-500 font-mono">/100</span>
              </div>

              <div
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: currentTheme.bg,
                  borderColor: currentTheme.hex,
                  color: currentTheme.hex,
                  boxShadow: `0 0 16px ${currentTheme.glow}`,
                }}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{data.rating}</span>
              </div>

              {/* Day change vs yesterday */}
              <div className="text-[11px] font-mono font-medium text-neutral-400 mt-1">
                {prevCloseDiff > 0 ? (
                  <span className="text-emerald-400 flex items-center justify-center gap-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" /> +{prevCloseDiff} pts vs yesterday
                  </span>
                ) : prevCloseDiff < 0 ? (
                  <span className="text-rose-400 flex items-center justify-center gap-0.5">
                    <ArrowDownRight className="w-3.5 h-3.5" /> {prevCloseDiff} pts vs yesterday
                  </span>
                ) : (
                  <span className="text-neutral-400">Unchanged vs yesterday</span>
                )}
              </div>
            </div>
          </div>

          {/* Sentiment Zone Legend */}
          <div className="w-full grid grid-cols-5 gap-1 text-[10px] text-center font-mono">
            <div
              className={`p-1.5 rounded-lg border transition-all ${
                data.score < 25
                  ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-bold shadow-sm'
                  : 'bg-[#141824] border-[#1e2333] text-neutral-500'
              }`}
            >
              <span>Ext. Fear</span>
              <span className="block text-[9px] opacity-75">0-24</span>
            </div>
            <div
              className={`p-1.5 rounded-lg border transition-all ${
                data.score >= 25 && data.score < 45
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300 font-bold shadow-sm'
                  : 'bg-[#141824] border-[#1e2333] text-neutral-500'
              }`}
            >
              <span>Fear</span>
              <span className="block text-[9px] opacity-75">25-44</span>
            </div>
            <div
              className={`p-1.5 rounded-lg border transition-all ${
                data.score >= 45 && data.score <= 55
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold shadow-sm'
                  : 'bg-[#141824] border-[#1e2333] text-neutral-500'
              }`}
            >
              <span>Neutral</span>
              <span className="block text-[9px] opacity-75">45-55</span>
            </div>
            <div
              className={`p-1.5 rounded-lg border transition-all ${
                data.score > 55 && data.score <= 75
                  ? 'bg-lime-500/20 border-lime-500 text-lime-300 font-bold shadow-sm'
                  : 'bg-[#141824] border-[#1e2333] text-neutral-500'
              }`}
            >
              <span>Greed</span>
              <span className="block text-[9px] opacity-75">56-75</span>
            </div>
            <div
              className={`p-1.5 rounded-lg border transition-all ${
                data.score > 75
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-sm'
                  : 'bg-[#141824] border-[#1e2333] text-neutral-500'
              }`}
            >
              <span>Ext. Greed</span>
              <span className="block text-[9px] opacity-75">76-100</span>
            </div>
          </div>
        </div>

        {/* Right Column: Multi-tab Benchmarks, Sparkline & Drivers (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Historical Benchmarks Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-tabular">
            {/* Previous Close */}
            <div className="bg-[#0e111a] p-3.5 rounded-xl border border-[#1e2333] space-y-1">
              <span className="text-[10px] text-neutral-400 uppercase font-semibold">Previous Close</span>
              <div className="text-xl font-bold font-mono text-white flex items-center justify-between">
                <span>{data.previousClose}</span>
                <span
                  className={`text-xs font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                    prevCloseDiff >= 0
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {prevCloseDiff >= 0 ? '+' : ''}
                  {prevCloseDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block truncate">
                {getClassificationColor(
                  data.previousClose < 25
                    ? 'Extreme Fear'
                    : data.previousClose < 45
                    ? 'Fear'
                    : data.previousClose <= 55
                    ? 'Neutral'
                    : data.previousClose <= 75
                    ? 'Greed'
                    : 'Extreme Greed'
                ).name}
              </span>
            </div>

            {/* 1 Week Ago */}
            <div className="bg-[#0e111a] p-3.5 rounded-xl border border-[#1e2333] space-y-1">
              <span className="text-[10px] text-neutral-400 uppercase font-semibold">1 Week Ago</span>
              <div className="text-xl font-bold font-mono text-white flex items-center justify-between">
                <span>{data.oneWeekAgo}</span>
                <span
                  className={`text-xs font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                    weekDiff >= 0
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {weekDiff >= 0 ? '+' : ''}
                  {weekDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block truncate">
                {getClassificationColor(
                  data.oneWeekAgo < 25
                    ? 'Extreme Fear'
                    : data.oneWeekAgo < 45
                    ? 'Fear'
                    : data.oneWeekAgo <= 55
                    ? 'Neutral'
                    : data.oneWeekAgo <= 75
                    ? 'Greed'
                    : 'Extreme Greed'
                ).name}
              </span>
            </div>

            {/* 1 Month Ago */}
            <div className="bg-[#0e111a] p-3.5 rounded-xl border border-[#1e2333] space-y-1">
              <span className="text-[10px] text-neutral-400 uppercase font-semibold">1 Month Ago</span>
              <div className="text-xl font-bold font-mono text-white flex items-center justify-between">
                <span>{data.oneMonthAgo}</span>
                <span
                  className={`text-xs font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                    monthDiff >= 0
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {monthDiff >= 0 ? '+' : ''}
                  {monthDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block truncate">
                {getClassificationColor(
                  data.oneMonthAgo < 25
                    ? 'Extreme Fear'
                    : data.oneMonthAgo < 45
                    ? 'Fear'
                    : data.oneMonthAgo <= 55
                    ? 'Neutral'
                    : data.oneMonthAgo <= 75
                    ? 'Greed'
                    : 'Extreme Greed'
                ).name}
              </span>
            </div>

            {/* 1 Year Ago */}
            <div className="bg-[#0e111a] p-3.5 rounded-xl border border-[#1e2333] space-y-1">
              <span className="text-[10px] text-neutral-400 uppercase font-semibold">1 Year Ago</span>
              <div className="text-xl font-bold font-mono text-white flex items-center justify-between">
                <span>{data.oneYearAgo}</span>
                <span
                  className={`text-xs font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                    yearDiff >= 0
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {yearDiff >= 0 ? '+' : ''}
                  {yearDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block truncate">
                {getClassificationColor(
                  data.oneYearAgo < 25
                    ? 'Extreme Fear'
                    : data.oneYearAgo < 45
                    ? 'Fear'
                    : data.oneYearAgo <= 55
                    ? 'Neutral'
                    : data.oneYearAgo <= 75
                    ? 'Greed'
                    : 'Extreme Greed'
                ).name}
              </span>
            </div>
          </div>

          {/* Contrarian Strategic Tactical Posture */}
          {data.contrarianSignal && (
            <div
              className={`p-4 rounded-xl border space-y-1.5 transition-colors ${
                data.contrarianSignal.bias === 'OVERSOLD_ACCUMULATION'
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : data.contrarianSignal.bias === 'OVERBOUGHT_DEFENSIVE'
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-blue-500/10 border-blue-500/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className={`w-4 h-4 ${
                      data.contrarianSignal.bias === 'OVERSOLD_ACCUMULATION'
                        ? 'text-emerald-400'
                        : data.contrarianSignal.bias === 'OVERBOUGHT_DEFENSIVE'
                        ? 'text-amber-400'
                        : 'text-blue-400'
                    }`}
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    {data.contrarianSignal.headline}
                  </span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-900/80 text-neutral-300 font-mono font-semibold">
                  {data.contrarianSignal.bias.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {data.contrarianSignal.advice}
              </p>
            </div>
          )}

          {/* Sub-view Navigation Tabs */}
          <div className="flex items-center justify-between border-b border-[#202434] pb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-400 hover:text-white bg-[#141824]'
                }`}
              >
                Historical Sparkline
              </button>
              <button
                onClick={() => setActiveTab('drivers')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'drivers'
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-400 hover:text-white bg-[#141824]'
                }`}
              >
                Sentiment Drivers ({data.marketDrivers?.length || 0})
              </button>
            </div>

            {activeTab === 'overview' && (
              <div className="flex items-center gap-1 bg-[#141824] p-0.5 rounded-lg border border-[#1e2333]">
                {(['7D', '14D', '30D'] as const).map((range) => (
                  <button
                    key={range}
                    onClick={() => setTrendRange(range)}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors ${
                      trendRange === range
                        ? 'bg-neutral-800 text-white shadow'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tab 1: Historical Trend Sparkline */}
          {activeTab === 'overview' && (
            <div className="bg-[#0e111a] border border-[#1e2333] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-blue-400" />
                  {trendRange} Daily Sentiment Trajectory
                </span>
                <span className="text-[11px] font-mono text-neutral-400">
                  Range Avg: <strong className="text-white font-mono">{avgHistoricalScore}</strong>
                </span>
              </div>

              {/* Sparkline Canvas Area */}
              <div className="relative w-full h-[120px]">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  preserveAspectRatio="none"
                  className="w-full h-full overflow-visible"
                >
                  <defs>
                    <linearGradient id="sentimentAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={currentTheme.hex} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={currentTheme.hex} stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Neutral 50 Midline */}
                  <line
                    x1={paddingX}
                    y1={svgHeight / 2}
                    x2={svgWidth - paddingX}
                    y2={svgHeight / 2}
                    stroke="#262c3e"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />

                  {/* Area Under Curve */}
                  <path d={getSparklineArea()} fill="url(#sentimentAreaGrad)" />

                  {/* Trend Line */}
                  <path
                    d={getSparklinePath()}
                    fill="none"
                    stroke={currentTheme.hex}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Data Points */}
                  {trendPoints.map((pt, i) => {
                    const x = paddingX + (i / (trendPoints.length - 1)) * (svgWidth - 2 * paddingX);
                    const y = svgHeight - paddingY - (pt.score / 100) * (svgHeight - 2 * paddingY);
                    const isHovered = hoveredPoint?.date === pt.date;

                    return (
                      <g
                        key={pt.date}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredPoint(pt)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={isHovered ? 5.5 : 3}
                          fill={isHovered ? '#ffffff' : currentTheme.hex}
                          stroke="#0e111a"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Hover Tooltip display */}
                {hoveredPoint && (
                  <div className="absolute top-1 right-2 bg-neutral-900 border border-neutral-700 px-2.5 py-1 rounded-lg text-xs font-mono shadow-lg flex items-center gap-2">
                    <span className="text-neutral-400">{hoveredPoint.date}</span>
                    <span className="font-bold text-white">Score: {hoveredPoint.score}</span>
                    <span className="text-[10px] text-blue-400 font-sans">({hoveredPoint.rating})</span>
                  </div>
                )}
              </div>

              {/* Sparkline Axis Legend */}
              <div className="flex items-center justify-between text-[10px] text-neutral-500 font-mono pt-1 border-t border-[#1e2333]">
                <span>{trendPoints[0]?.date || 'Past'}</span>
                <span className="text-neutral-400">50 Neutral Equilibrium</span>
                <span>{trendPoints[trendPoints.length - 1]?.date || 'Today'}</span>
              </div>
            </div>
          )}

          {/* Tab 2: Market Sentiment Drivers */}
          {activeTab === 'drivers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(data.marketDrivers || []).map((driver) => {
                const isBull = driver.sentiment === 'BULLISH';
                const isBear = driver.sentiment === 'BEARISH';

                return (
                  <div
                    key={driver.name}
                    className="bg-[#0e111a] border border-[#1e2333] p-3.5 rounded-xl space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white truncate max-w-[170px]">
                        {driver.name}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase font-mono ${
                          isBull
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : isBear
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {driver.sentiment}
                      </span>
                    </div>
                    <div className="text-xs font-mono font-semibold text-neutral-200">
                      {driver.value}
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-tight">
                      {driver.impact}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketSentimentIndex;
