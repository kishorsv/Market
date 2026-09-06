import React, { useState, useEffect } from 'react';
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
  Clock,
  ShieldAlert,
  Compass,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  CheckCircle2,
  Calendar,
  Zap,
} from 'lucide-react';

interface Props {
  className?: string;
}

export const MarketSentimentGauge: React.FC<Props> = ({ className = '' }) => {
  const [data, setData] = useState<FearAndGreedData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [trendRange, setTrendRange] = useState<'7D' | '14D' | '30D'>('30D');
  const [hoveredPoint, setHoveredPoint] = useState<FearAndGreedHistoricalPoint | null>(null);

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
      setError(err.message || 'Unable to fetch real-time sentiment data');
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
          text: 'text-rose-500',
          bg: 'bg-rose-500/10',
          border: 'border-rose-500/30',
          badge: 'bg-rose-500 text-white',
          hex: '#f43f5e',
          glow: 'rgba(244, 63, 94, 0.4)',
        };
      case 'Fear':
        return {
          text: 'text-orange-400',
          bg: 'bg-orange-500/10',
          border: 'border-orange-500/30',
          badge: 'bg-orange-500 text-white',
          hex: '#fb923c',
          glow: 'rgba(251, 146, 60, 0.4)',
        };
      case 'Neutral':
        return {
          text: 'text-amber-400',
          bg: 'bg-amber-500/10',
          border: 'border-amber-500/30',
          badge: 'bg-amber-500 text-white',
          hex: '#fbbf24',
          glow: 'rgba(251, 191, 36, 0.4)',
        };
      case 'Greed':
        return {
          text: 'text-lime-400',
          bg: 'bg-lime-500/10',
          border: 'border-lime-500/30',
          badge: 'bg-lime-500 text-neutral-950 font-bold',
          hex: '#a3e635',
          glow: 'rgba(163, 230, 53, 0.4)',
        };
      case 'Extreme Greed':
      default:
        return {
          text: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
          border: 'border-emerald-500/30',
          badge: 'bg-emerald-500 text-neutral-950 font-bold',
          hex: '#10b981',
          glow: 'rgba(16, 185, 129, 0.4)',
        };
    }
  };

  if (isLoading && !data) {
    return (
      <div
        id="market-sentiment-gauge-loading"
        className={`bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-4 ${className}`}
      >
        <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-white">Fetching Live Market Sentiment Gauge...</p>
          <p className="text-xs text-neutral-400 font-mono">Querying external real-time Fear & Greed index feeds</p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div
        id="market-sentiment-gauge-error"
        className={`bg-neutral-900 border border-rose-900/50 rounded-2xl p-6 text-center space-y-4 ${className}`}
      >
        <div className="flex items-center justify-center gap-2 text-rose-400">
          <ShieldAlert className="w-5 h-5" />
          <span className="text-sm font-bold">Failed to load real-time sentiment gauge</span>
        </div>
        <p className="text-xs text-neutral-400 max-w-md mx-auto">{error}</p>
        <button
          id="btn-retry-sentiment"
          onClick={() => fetchSentiment(true)}
          className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold border border-neutral-700 inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  if (!data) return null;

  const currentTheme = getClassificationColor(data.rating);

  // SVG Gauge calculations
  // Angle spans from -180 deg to 0 deg (or 180 to 0) across a semicircle
  // Score 0 -> 180 deg (left), Score 50 -> 90 deg (top), Score 100 -> 0 deg (right)
  const clampedScore = Math.max(0, Math.min(100, data.score));
  // Needle rotation in degrees: 0 score = -90deg (pointing left), 50 = 0deg (pointing up), 100 = +90deg (pointing right)
  const needleAngle = (clampedScore / 100) * 180 - 90;

  // Filter historical points for sparkline
  const sliceCount = trendRange === '7D' ? 7 : trendRange === '14D' ? 14 : 30;
  const trendPoints = (data.historicalData || []).slice(-sliceCount);

  // Sparkline SVG coordinates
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

  // Deltas
  const prevCloseDiff = data.score - data.previousClose;
  const weekDiff = data.score - data.oneWeekAgo;
  const monthDiff = data.score - data.oneMonthAgo;

  return (
    <div
      id="market-sentiment-gauge"
      className={`bg-neutral-900 border border-neutral-800 rounded-2xl shadow-xl overflow-hidden ${className}`}
    >
      {/* Top Header Bar */}
      <div className="p-6 border-b border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Gauge className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-white tracking-tight">Market Sentiment Gauge</h2>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE FEED</span>
            </div>
            {data.isRealTime && (
              <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-mono hidden sm:inline-block">
                {data.source}
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-400">
            Real-time Fear & Greed index synthesized from multi-factor volatility, market momentum, and put/call sentiment.
          </p>
        </div>

        {/* Refresh & Timestamp Controls */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[11px] text-neutral-400 block font-mono">
              {data.timeUntilNextUpdate || 'Real-time sync'}
            </span>
            <span className="text-[10px] text-neutral-500">
              Updated: {new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <button
            id="btn-refresh-sentiment"
            onClick={() => fetchSentiment(true)}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-white text-xs font-semibold border border-neutral-700 flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            title="Fetch latest Fear & Greed data from external API"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Main Body Grid */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Semicircular Speedometer Dial & Current Score (5 cols on desktop) */}
        <div className="lg:col-span-5 bg-neutral-950/70 border border-neutral-800/90 rounded-2xl p-6 flex flex-col items-center justify-between space-y-6">
          <div className="w-full flex items-center justify-between text-xs text-neutral-400 pb-2 border-b border-neutral-800/80">
            <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-blue-400" />
              Institutional Macro Index
            </span>
            <span className="font-mono text-[11px] text-neutral-400">Scale: 0 — 100</span>
          </div>

          {/* SVG Semicircle Speedometer */}
          <div className="relative w-full max-w-[320px] aspect-[2/1.3] flex flex-col items-center justify-end">
            <svg
              viewBox="0 0 240 140"
              className="w-full h-full overflow-visible drop-shadow-md"
            >
              <defs>
                {/* Arc Gradients */}
                <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="25%" stopColor="#fb923c" />
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="75%" stopColor="#a3e635" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>

                <filter id="needleShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.6" />
                </filter>
              </defs>

              {/* Background Arc Track */}
              <path
                d="M 25 125 A 95 95 0 0 1 215 125"
                fill="none"
                stroke="#262626"
                strokeWidth="18"
                strokeLinecap="round"
              />

              {/* Colored Segments Arc with Gradient */}
              <path
                d="M 25 125 A 95 95 0 0 1 215 125"
                fill="none"
                stroke="url(#gaugeGradient)"
                strokeWidth="16"
                strokeLinecap="round"
                opacity="0.85"
              />

              {/* Range Tick Labels */}
              <text x="25" y="140" fill="#737373" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                0
              </text>
              <text x="65" y="55" fill="#737373" fontSize="8" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                25
              </text>
              <text x="120" y="24" fill="#737373" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                50
              </text>
              <text x="175" y="55" fill="#737373" fontSize="8" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                75
              </text>
              <text x="215" y="140" fill="#737373" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                100
              </text>

              {/* Active Needle */}
              <g
                transform={`rotate(${needleAngle}, 120, 125)`}
                filter="url(#needleShadow)"
                className="transition-transform duration-700 ease-out"
              >
                {/* Needle Line */}
                <polygon
                  points="117,125 123,125 121,38 119,38"
                  fill="#ffffff"
                />
                {/* Needle Tip Accent */}
                <polygon
                  points="119,38 121,38 120,32"
                  fill={currentTheme.hex}
                />
              </g>

              {/* Center Pivot Circle */}
              <circle cx="120" cy="125" r="9" fill="#171717" stroke="#404040" strokeWidth="2.5" />
              <circle cx="120" cy="125" r="4" fill={currentTheme.hex} />
            </svg>

            {/* Numeric Score and Rating Badge */}
            <div className="text-center mt-2 space-y-1">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-4xl sm:text-5xl font-black text-white font-mono tracking-tight">
                  {data.score}
                </span>
                <span className="text-xs text-neutral-500 font-mono">/100</span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider"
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
            </div>
          </div>

          {/* Scale Legend Ribbons */}
          <div className="w-full grid grid-cols-5 gap-1 text-[10px] text-center font-mono">
            <div className={`p-1.5 rounded-lg border ${data.score < 25 ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-bold' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}>
              <span>Ext. Fear</span>
              <span className="block text-[9px] opacity-75">0-24</span>
            </div>
            <div className={`p-1.5 rounded-lg border ${data.score >= 25 && data.score < 45 ? 'bg-orange-500/20 border-orange-500 text-orange-300 font-bold' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}>
              <span>Fear</span>
              <span className="block text-[9px] opacity-75">25-44</span>
            </div>
            <div className={`p-1.5 rounded-lg border ${data.score >= 45 && data.score <= 55 ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}>
              <span>Neutral</span>
              <span className="block text-[9px] opacity-75">45-55</span>
            </div>
            <div className={`p-1.5 rounded-lg border ${data.score > 55 && data.score <= 75 ? 'bg-lime-500/20 border-lime-500 text-lime-300 font-bold' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}>
              <span>Greed</span>
              <span className="block text-[9px] opacity-75">56-75</span>
            </div>
            <div className={`p-1.5 rounded-lg border ${data.score > 75 ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}>
              <span>Ext. Greed</span>
              <span className="block text-[9px] opacity-75">76-100</span>
            </div>
          </div>
        </div>

        {/* Right Column: Historical Benchmarks + Sparkline + Market Drivers (7 cols on desktop) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Historical Benchmarks Comparison Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Yesterday / Previous Close */}
            <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800/90 space-y-1">
              <span className="text-[11px] text-neutral-400 block">Previous Close</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-white">{data.previousClose}</span>
                <span
                  className={`text-xs font-mono font-semibold flex items-center ${
                    prevCloseDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {prevCloseDiff >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  {prevCloseDiff >= 0 ? `+${prevCloseDiff}` : prevCloseDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block">Yesterday</span>
            </div>

            {/* 1 Week Ago */}
            <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800/90 space-y-1">
              <span className="text-[11px] text-neutral-400 block">1 Week Ago</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-white">{data.oneWeekAgo}</span>
                <span
                  className={`text-xs font-mono font-semibold flex items-center ${
                    weekDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {weekDiff >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  {weekDiff >= 0 ? `+${weekDiff}` : weekDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block">7 Days Prior</span>
            </div>

            {/* 1 Month Ago */}
            <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800/90 space-y-1">
              <span className="text-[11px] text-neutral-400 block">1 Month Ago</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-white">{data.oneMonthAgo}</span>
                <span
                  className={`text-xs font-mono font-semibold flex items-center ${
                    monthDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {monthDiff >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  {monthDiff >= 0 ? `+${monthDiff}` : monthDiff}
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 block">30 Days Prior</span>
            </div>

            {/* 1 Year Ago */}
            <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800/90 space-y-1">
              <span className="text-[11px] text-neutral-400 block">1 Year Ago</span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono text-white">{data.oneYearAgo}</span>
                <span className="text-xs font-mono text-neutral-400">Baseline</span>
              </div>
              <span className="text-[10px] text-neutral-500 block">Annual Comp</span>
            </div>
          </div>

          {/* Historical Sparkline Chart Card */}
          <div className="bg-neutral-950/70 border border-neutral-800/90 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Sentiment Trajectory
                </span>
                {hoveredPoint && (
                  <span className="text-xs font-mono text-neutral-300 ml-2">
                    {hoveredPoint.date}: <strong className="text-white">{hoveredPoint.score}</strong> ({hoveredPoint.rating})
                  </span>
                )}
              </div>

              {/* Timeframe selector */}
              <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 text-[11px] font-mono">
                {(['7D', '14D', '30D'] as const).map((range) => (
                  <button
                    key={range}
                    onClick={() => setTrendRange(range)}
                    className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                      trendRange === range
                        ? 'bg-blue-600 text-white font-semibold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            {/* SVG Sparkline */}
            <div className="relative w-full h-[120px] bg-neutral-900/40 rounded-xl border border-neutral-800/60 p-2 overflow-hidden">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-full preserve-3d"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={currentTheme.hex} stopOpacity="0.4" />
                    <stop offset="100%" stopColor={currentTheme.hex} stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Neutral Line (50) */}
                <line
                  x1={paddingX}
                  y1={svgHeight / 2}
                  x2={svgWidth - paddingX}
                  y2={svgHeight / 2}
                  stroke="#404040"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />

                {/* Greed Line (75) */}
                <line
                  x1={paddingX}
                  y1={svgHeight * 0.25}
                  x2={svgWidth - paddingX}
                  y2={svgHeight * 0.25}
                  stroke="#262626"
                  strokeDasharray="2 2"
                  strokeWidth="1"
                />

                {/* Fear Line (25) */}
                <line
                  x1={paddingX}
                  y1={svgHeight * 0.75}
                  x2={svgWidth - paddingX}
                  y2={svgHeight * 0.75}
                  stroke="#262626"
                  strokeDasharray="2 2"
                  strokeWidth="1"
                />

                {/* Filled Area */}
                <path d={getSparklineArea()} fill="url(#trendGradient)" />

                {/* Trajectory Line */}
                <path
                  d={getSparklinePath()}
                  fill="none"
                  stroke={currentTheme.hex}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Points */}
                {trendPoints.map((pt, idx) => {
                  const x = paddingX + (idx / (trendPoints.length - 1)) * (svgWidth - 2 * paddingX);
                  const y =
                    svgHeight -
                    paddingY -
                    (pt.score / 100) * (svgHeight - 2 * paddingY);
                  const isLast = idx === trendPoints.length - 1;

                  return (
                    <circle
                      key={pt.date}
                      cx={x}
                      cy={y}
                      r={isLast ? 4 : 2.5}
                      fill={isLast ? '#ffffff' : currentTheme.hex}
                      stroke={isLast ? currentTheme.hex : '#171717'}
                      strokeWidth={isLast ? 2 : 1}
                      className="cursor-pointer hover:r-5 transition-all"
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onMouseLeave={() => setHoveredPoint(null)}
                    />
                  );
                })}
              </svg>

              {/* Threshold Labels */}
              <div className="absolute top-2 right-2 flex items-center gap-3 text-[10px] font-mono text-neutral-500 pointer-events-none">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-emerald-500/60 inline-block" /> Greed &gt; 55
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-rose-500/60 inline-block" /> Fear &lt; 45
                </span>
              </div>
            </div>
          </div>

          {/* Tactical Contrarian Playbook Box */}
          <div
            className={`p-4 rounded-xl border space-y-1.5 ${
              data.contrarianSignal.bias === 'OVERBOUGHT_DEFENSIVE'
                ? 'bg-amber-500/10 border-amber-500/30'
                : data.contrarianSignal.bias === 'OVERSOLD_ACCUMULATION'
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-neutral-950 border-neutral-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
                Contrarian Risk Outlook: {data.contrarianSignal.headline}
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  data.contrarianSignal.bias === 'OVERBOUGHT_DEFENSIVE'
                    ? 'bg-amber-500/20 text-amber-300'
                    : data.contrarianSignal.bias === 'OVERSOLD_ACCUMULATION'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {data.contrarianSignal.bias.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              {data.contrarianSignal.advice}
            </p>
          </div>
        </div>
      </div>

      {/* 6 Institutional Market Sentiment Drivers Grid */}
      {data.marketDrivers && data.marketDrivers.length > 0 && (
        <div className="px-6 pb-6 pt-2 border-t border-neutral-800/80 space-y-3">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              Key Macro Mood Drivers
            </span>
            <span className="text-[11px] font-mono">6 Underlying Sentiment Indicators</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.marketDrivers.map((driver) => {
              const isBull = driver.sentiment === 'BULLISH';
              const isBear = driver.sentiment === 'BEARISH';

              return (
                <div
                  key={driver.name}
                  className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800/80 space-y-1.5 hover:border-neutral-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">{driver.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                        isBull
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : isBear
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {driver.sentiment}
                    </span>
                  </div>
                  <div className="text-xs font-mono font-bold text-neutral-200">
                    {driver.value}
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-snug">
                    {driver.impact}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
