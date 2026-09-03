import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { PricePoint, PredictionPoint, TimeFrame, ChartType } from '../../types/stock';
import {
  CandlestickChart as CandleIcon,
  LineChart as LineIcon,
  AreaChart as AreaIcon,
  Sparkles,
  Sliders,
  Maximize2,
  TrendingUp,
  Brain,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { api } from '../../services/api';

interface ChartProps {
  history: PricePoint[];
  forecastPoints?: PredictionPoint[];
  symbol: string;
  currency?: string;
  onExplainChart?: () => void;
}

export const InteractiveStockChart: React.FC<ChartProps> = ({
  history,
  forecastPoints = [],
  symbol,
  currency = 'USD',
  onExplainChart,
}) => {
  const {
    timeframe,
    setTimeframe,
    chartType,
    setChartType,
    indicators,
    toggleIndicator,
    selectedModel,
    selectedHorizon,
    addNotification,
  } = useApp();

  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [chartExplanation, setChartExplanation] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter history according to selected timeframe
  const filteredHistory = useMemo(() => {
    if (!history || history.length === 0) return [];
    const countMap: Record<TimeFrame, number> = {
      '1D': 1,
      '1W': 7,
      '1M': 22,
      '3M': 65,
      '6M': 130,
      '1Y': 252,
      '5Y': 1260,
      'ALL': history.length,
    };
    const count = countMap[timeframe] || 130;
    return history.slice(-count);
  }, [history, timeframe]);

  // Combined dataset with historical + forecast points
  const combinedPoints = useMemo(() => {
    const points: {
      date: string;
      open?: number;
      high?: number;
      low?: number;
      close: number;
      volume?: number;
      sma20?: number;
      sma50?: number;
      sma200?: number;
      bbUpper?: number;
      bbLower?: number;
      rsi?: number;
      isForecast?: boolean;
      estimatedPrice?: number;
      upperBand80?: number;
      lowerBand80?: number;
      upperBand95?: number;
      lowerBand95?: number;
    }[] = filteredHistory.map((h) => ({
      date: h.timestamp,
      open: h.open,
      high: h.high,
      low: h.low,
      close: h.close,
      volume: h.volume,
      sma20: h.sma20,
      sma50: h.sma50,
      sma200: h.sma200,
      bbUpper: h.bbUpper,
      bbLower: h.bbLower,
      rsi: h.rsi,
      isForecast: false,
    }));

    if (forecastPoints && forecastPoints.length > 0) {
      // Append future points (skip first if duplicate with last historical)
      const future = forecastPoints.slice(1).map((f) => ({
        date: f.date,
        close: f.estimatedPrice,
        isForecast: true,
        estimatedPrice: f.estimatedPrice,
        upperBand80: f.upperBand80,
        lowerBand80: f.lowerBand80,
        upperBand95: f.upperBand95,
        lowerBand95: f.lowerBand95,
      }));
      points.push(...future);
    }
    return points;
  }, [filteredHistory, forecastPoints]);

  // Calculate Price domain (min, max) with safety margin
  const { minPrice, maxPrice, maxVolume } = useMemo(() => {
    if (combinedPoints.length === 0) return { minPrice: 0, maxPrice: 100, maxVolume: 1000 };

    let min = Infinity;
    let max = -Infinity;
    let maxVol = 0;

    for (const p of combinedPoints) {
      const candidates = [
        p.low ?? p.close,
        p.high ?? p.close,
        p.close,
        p.lowerBand95,
        p.upperBand95,
        p.bbLower,
        p.bbUpper,
      ].filter((x): x is number => typeof x === 'number');

      for (const val of candidates) {
        if (val < min) min = val;
        if (val > max) max = val;
      }
      if (p.volume && p.volume > maxVol) maxVol = p.volume;
    }

    const padding = (max - min) * 0.08 || 5;
    return {
      minPrice: Math.max(0, min - padding),
      maxPrice: max + padding,
      maxVolume: maxVol || 1000000,
    };
  }, [combinedPoints]);

  // SVG dimensions
  const svgWidth = 900;
  const mainHeight = 320;
  const rsiHeight = 80;
  const totalSvgHeight = indicators.rsi ? mainHeight + rsiHeight + 20 : mainHeight;

  // Coordinate mapping functions
  const getX = (index: number) => {
    if (combinedPoints.length <= 1) return svgWidth / 2;
    return (index / (combinedPoints.length - 1)) * (svgWidth - 60) + 10;
  };

  const getY = (price: number) => {
    if (maxPrice === minPrice) return mainHeight / 2;
    return mainHeight - 20 - ((price - minPrice) / (maxPrice - minPrice)) * (mainHeight - 40);
  };

  const getRsiY = (rsiVal: number) => {
    const clamped = Math.min(100, Math.max(0, rsiVal));
    return mainHeight + 20 + rsiHeight - (clamped / 100) * rsiHeight;
  };

  // Generate SVG Path for Lines / Areas
  const historicalOnly = combinedPoints.filter((p) => !p.isForecast);
  const forecastOnly = combinedPoints.filter((p) => p.isForecast);

  // Line paths
  const historicalPath = historicalOnly
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.close).toFixed(1)}`)
    .join(' ');

  const areaPath =
    historicalOnly.length > 0
      ? `${historicalPath} L ${getX(historicalOnly.length - 1).toFixed(1)} ${mainHeight - 20} L ${getX(0).toFixed(1)} ${mainHeight - 20} Z`
      : '';

  // Forecast path starting from last historical point
  const forecastStartIndex = Math.max(0, historicalOnly.length - 1);
  const forecastPath =
    combinedPoints.length > historicalOnly.length
      ? combinedPoints
          .slice(forecastStartIndex)
          .map((p, idx) => {
            const actualIndex = forecastStartIndex + idx;
            const price = p.estimatedPrice || p.close;
            return `${idx === 0 ? 'M' : 'L'} ${getX(actualIndex).toFixed(1)} ${getY(price).toFixed(1)}`;
          })
          .join(' ')
      : '';

  // Uncertainty bands (80% and 95% confidence intervals)
  const confidenceCone95 = useMemo(() => {
    if (combinedPoints.length <= historicalOnly.length) return '';
    const slice = combinedPoints.slice(forecastStartIndex);

    // Top curve forward
    const upperStr = slice
      .map((p, idx) => {
        const i = forecastStartIndex + idx;
        const up = p.upperBand95 || p.close;
        return `${idx === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(up).toFixed(1)}`;
      })
      .join(' ');

    // Bottom curve backward
    const lowerStr = slice
      .slice()
      .reverse()
      .map((p, idx) => {
        const i = forecastStartIndex + (slice.length - 1 - idx);
        const low = p.lowerBand95 || p.close;
        return `L ${getX(i).toFixed(1)} ${getY(low).toFixed(1)}`;
      })
      .join(' ');

    return `${upperStr} ${lowerStr} Z`;
  }, [combinedPoints, forecastStartIndex]);

  const confidenceCone80 = useMemo(() => {
    if (combinedPoints.length <= historicalOnly.length) return '';
    const slice = combinedPoints.slice(forecastStartIndex);

    const upperStr = slice
      .map((p, idx) => {
        const i = forecastStartIndex + idx;
        const up = p.upperBand80 || p.close;
        return `${idx === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(up).toFixed(1)}`;
      })
      .join(' ');

    const lowerStr = slice
      .slice()
      .reverse()
      .map((p, idx) => {
        const i = forecastStartIndex + (slice.length - 1 - idx);
        const low = p.lowerBand80 || p.close;
        return `L ${getX(i).toFixed(1)} ${getY(low).toFixed(1)}`;
      })
      .join(' ');

    return `${upperStr} ${lowerStr} Z`;
  }, [combinedPoints, forecastStartIndex]);

  // Indicator lines (SMA20, SMA50)
  const sma20Path = useMemo(() => {
    if (!indicators.sma20) return '';
    return historicalOnly
      .map((p, i) => (p.sma20 ? `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.sma20).toFixed(1)}` : ''))
      .filter(Boolean)
      .join(' ');
  }, [historicalOnly, indicators.sma20]);

  const sma50Path = useMemo(() => {
    if (!indicators.sma50) return '';
    return historicalOnly
      .map((p, i) => (p.sma50 ? `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.sma50).toFixed(1)}` : ''))
      .filter(Boolean)
      .join(' ');
  }, [historicalOnly, indicators.sma50]);

  // Bollinger Bands
  const bbUpperPath = useMemo(() => {
    if (!indicators.bollinger) return '';
    return historicalOnly
      .map((p, i) => (p.bbUpper ? `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.bbUpper).toFixed(1)}` : ''))
      .filter(Boolean)
      .join(' ');
  }, [historicalOnly, indicators.bollinger]);

  const bbLowerPath = useMemo(() => {
    if (!indicators.bollinger) return '';
    return historicalOnly
      .map((p, i) => (p.bbLower ? `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.bbLower).toFixed(1)}` : ''))
      .filter(Boolean)
      .join(' ');
  }, [historicalOnly, indicators.bollinger]);

  // Handle Chart Explanation via AI
  const handleExplainChartClick = async () => {
    setIsExplaining(true);
    try {
      const res = await api.explainChart(symbol, chartType, timeframe);
      setChartExplanation(res.text);
      addNotification('success', 'Chart Analysis Ready', `AI has diagnosed ${symbol} chart dynamics.`);
    } catch (err) {
      console.error(err);
      addNotification('error', 'Analysis Error', 'Failed to generate chart explanation.');
    } finally {
      setIsExplaining(false);
    }
  };

  // Active hover point
  const activePoint = hoverIndex !== null && combinedPoints[hoverIndex] ? combinedPoints[hoverIndex] : null;

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xl relative flex flex-col gap-4">
      {/* Chart Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 pb-4">
        {/* Left: Chart Type & Indicator Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Type Selector */}
          <div className="flex items-center bg-neutral-950 p-1 rounded-xl border border-neutral-800">
            <button
              onClick={() => setChartType('candlestick')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                chartType === 'candlestick'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Candlestick Chart"
            >
              <CandleIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Candles</span>
            </button>
            <button
              onClick={() => setChartType('area')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                chartType === 'area'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Area Chart"
            >
              <AreaIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Area</span>
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                chartType === 'line'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Line Chart"
            >
              <LineIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Line</span>
            </button>
          </div>

          {/* Indicator Quick Toggles */}
          <div className="hidden lg:flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
            <button
              onClick={() => toggleIndicator('sma20')}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                indicators.sma20
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              SMA 20
            </button>
            <button
              onClick={() => toggleIndicator('sma50')}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                indicators.sma50
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              SMA 50
            </button>
            <button
              onClick={() => toggleIndicator('bollinger')}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                indicators.bollinger
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Bollinger
            </button>
            <button
              onClick={() => toggleIndicator('rsi')}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                indicators.rsi
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              RSI (14)
            </button>
            <button
              onClick={() => toggleIndicator('volume')}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                indicators.volume
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Volume
            </button>
          </div>
        </div>

        {/* Right: Timeframe Selectors & AI Explain Button */}
        <div className="flex items-center gap-2">
          {/* Timeframe Buttons */}
          <div className="flex items-center bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
            {(['1D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'ALL'] as TimeFrame[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-1 rounded-lg font-mono text-xs transition-all ${
                  timeframe === tf
                    ? 'bg-neutral-800 text-white font-bold shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* AI Explain My Chart Button */}
          <button
            onClick={handleExplainChartClick}
            disabled={isExplaining}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isExplaining ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">{isExplaining ? 'Diagnosing...' : 'Explain My Chart'}</span>
          </button>
        </div>
      </div>

      {/* Hover HUD / Crosshair Info Banner */}
      <div className="flex flex-wrap items-center justify-between text-xs font-mono bg-neutral-950/70 p-2.5 rounded-xl border border-neutral-800/80 gap-3">
        {activePoint ? (
          <>
            <div className="flex items-center gap-3">
              <span className="text-neutral-400">{activePoint.date}</span>
              {activePoint.isForecast ? (
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold">
                  AI FORECAST POINT
                </span>
              ) : (
                <>
                  <span className="text-neutral-300">
                    O: <span className="text-white">${activePoint.open?.toFixed(2)}</span>
                  </span>
                  <span className="text-neutral-300">
                    H: <span className="text-emerald-400">${activePoint.high?.toFixed(2)}</span>
                  </span>
                  <span className="text-neutral-300">
                    L: <span className="text-rose-400">${activePoint.low?.toFixed(2)}</span>
                  </span>
                  <span className="text-neutral-300">
                    C: <span className="text-white font-bold">${activePoint.close.toFixed(2)}</span>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-4 text-neutral-400 text-[11px]">
              {activePoint.isForecast ? (
                <>
                  <span className="text-cyan-400">
                    Est: ${activePoint.estimatedPrice?.toFixed(2)}
                  </span>
                  <span className="text-neutral-300">
                    80% CI: ${activePoint.lowerBand80?.toFixed(2)} - ${activePoint.upperBand80?.toFixed(2)}
                  </span>
                  <span className="text-neutral-300">
                    95% CI: ${activePoint.lowerBand95?.toFixed(2)} - ${activePoint.upperBand95?.toFixed(2)}
                  </span>
                </>
              ) : (
                <>
                  {activePoint.sma20 && indicators.sma20 && (
                    <span className="text-blue-400">SMA20: ${activePoint.sma20.toFixed(2)}</span>
                  )}
                  {activePoint.sma50 && indicators.sma50 && (
                    <span className="text-amber-400">SMA50: ${activePoint.sma50.toFixed(2)}</span>
                  )}
                  {activePoint.rsi && indicators.rsi && (
                    <span className="text-emerald-400">RSI: {activePoint.rsi.toFixed(1)}</span>
                  )}
                  {activePoint.volume && indicators.volume && (
                    <span>Vol: {(activePoint.volume / 1e6).toFixed(1)}M</span>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full text-neutral-400 text-xs">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
              Hover crosshair over any candle or prediction zone to inspect data points
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-[11px]">
                <span className="w-2.5 h-0.5 bg-cyan-400"></span> AI Forecast Line
              </span>
              <span className="flex items-center gap-1 text-[11px]">
                <span className="w-2.5 h-2 bg-cyan-500/20 rounded"></span> Uncertainty Cone
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main SVG Financial Chart Stage */}
      <div
        ref={containerRef}
        className="w-full relative select-none cursor-crosshair overflow-hidden rounded-xl bg-neutral-950/90 border border-neutral-800/80"
        onMouseMove={(e) => {
          if (!containerRef.current || combinedPoints.length === 0) return;
          const rect = containerRef.current.getBoundingClientRect();
          const relativeX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
          const idx = Math.round((relativeX / rect.width) * (combinedPoints.length - 1));
          setHoverIndex(idx);
        }}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <svg
          viewBox={`0 0 ${svgWidth} ${totalSvgHeight}`}
          className="w-full h-auto max-h-[460px] block"
          preserveAspectRatio="none"
        >
          <defs>
            {/* Area Gradient */}
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>

            {/* AI Prediction Cone Gradients */}
            <linearGradient id="cone95Gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="cone80Gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.12" />
            </linearGradient>

            {/* Bollinger Band ribbon */}
            <linearGradient id="bbGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Background Grid Lines & Price Labels */}
          {[0, 0.25, 0.5, 0.75, 1.0].map((ratio) => {
            const price = minPrice + (maxPrice - minPrice) * (1 - ratio);
            const y = 20 + ratio * (mainHeight - 40);
            return (
              <g key={ratio}>
                <line
                  x1="10"
                  y1={y}
                  x2={svgWidth - 60}
                  y2={y}
                  stroke="#262626"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={svgWidth - 50}
                  y={y + 3}
                  fill="#737373"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  ${price.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Historical vs Forecast Dividing Line */}
          {forecastStartIndex > 0 && (
            <g>
              <line
                x1={getX(forecastStartIndex)}
                y1="10"
                x2={getX(forecastStartIndex)}
                y2={mainHeight - 10}
                stroke="#06b6d4"
                strokeDasharray="4 4"
                strokeWidth="1.5"
                strokeOpacity="0.7"
              />
              <text
                x={getX(forecastStartIndex) + 6}
                y="24"
                fill="#06b6d4"
                fontSize="9"
                fontWeight="bold"
                fontFamily="sans-serif"
              >
                PROJECTION ORIGIN →
              </text>
            </g>
          )}

          {/* Volume Bars (rendered at bottom of main chart if enabled) */}
          {indicators.volume &&
            historicalOnly.map((p, i) => {
              if (!p.volume) return null;
              const x = getX(i);
              const barWidth = Math.max(2, (svgWidth / combinedPoints.length) * 0.7);
              const volRatio = p.volume / maxVolume;
              const barHeight = volRatio * 50;
              const y = mainHeight - 20 - barHeight;
              const isUp = (p.close || 0) >= (p.open || p.close);
              return (
                <rect
                  key={`vol-${i}`}
                  x={x - barWidth / 2}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill={isUp ? '#10b981' : '#f43f5e'}
                  opacity={0.25}
                />
              );
            })}

          {/* Bollinger Bands Ribbons */}
          {indicators.bollinger && (
            <>
              {bbUpperPath && (
                <path d={bbUpperPath} fill="none" stroke="#a855f7" strokeWidth="1" strokeDasharray="3 2" opacity="0.6" />
              )}
              {bbLowerPath && (
                <path d={bbLowerPath} fill="none" stroke="#a855f7" strokeWidth="1" strokeDasharray="3 2" opacity="0.6" />
              )}
            </>
          )}

          {/* Area Chart Mode */}
          {chartType === 'area' && areaPath && (
            <path d={areaPath} fill="url(#areaGradient)" />
          )}

          {/* Line Chart or Area Border Path */}
          {historicalPath && (
            <path
              d={historicalPath}
              fill="none"
              stroke="#3b82f6"
              strokeWidth={chartType === 'line' ? '2.5' : '2'}
              strokeLinecap="round"
            />
          )}

          {/* Candlestick Chart Mode */}
          {chartType === 'candlestick' &&
            historicalOnly.map((p, i) => {
              if (p.open === undefined || p.high === undefined || p.low === undefined) return null;
              const x = getX(i);
              const isUp = p.close >= p.open;
              const bodyTop = getY(Math.max(p.open, p.close));
              const bodyBottom = getY(Math.min(p.open, p.close));
              const bodyHeight = Math.max(1.5, bodyBottom - bodyTop);
              const highY = getY(p.high);
              const lowY = getY(p.low);
              const barWidth = Math.max(2.5, (svgWidth / combinedPoints.length) * 0.65);
              const color = isUp ? '#10b981' : '#f43f5e';

              return (
                <g key={`candle-${i}`}>
                  {/* High/Low Wick */}
                  <line x1={x} y1={highY} x2={x} y2={lowY} stroke={color} strokeWidth="1.2" />
                  {/* Candle Body */}
                  <rect
                    x={x - barWidth / 2}
                    y={bodyTop}
                    width={barWidth}
                    height={bodyHeight}
                    fill={color}
                    rx="1"
                  />
                </g>
              );
            })}

          {/* Technical Moving Average Overlays */}
          {indicators.sma20 && sma20Path && (
            <path d={sma20Path} fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" />
          )}
          {indicators.sma50 && sma50Path && (
            <path d={sma50Path} fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" />
          )}

          {/* AI PREDICTION UNCERTAINTY CONES */}
          {confidenceCone95 && <path d={confidenceCone95} fill="url(#cone95Gradient)" />}
          {confidenceCone80 && <path d={confidenceCone80} fill="url(#cone80Gradient)" />}

          {/* AI FORECAST LINE */}
          {forecastPath && (
            <path
              d={forecastPath}
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.5"
              strokeDasharray="4 2"
              strokeLinecap="round"
            />
          )}

          {/* Forecast Markers */}
          {forecastOnly.map((p, idx) => {
            const i = forecastStartIndex + 1 + idx;
            const x = getX(i);
            const y = getY(p.estimatedPrice || p.close);
            return (
              <circle
                key={`fc-${idx}`}
                cx={x}
                cy={y}
                r="3"
                fill="#06b6d4"
                stroke="#083344"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Crosshair Line on Hover */}
          {hoverIndex !== null && (
            <g>
              <line
                x1={getX(hoverIndex)}
                y1="10"
                x2={getX(hoverIndex)}
                y2={totalSvgHeight - 10}
                stroke="#94a3b8"
                strokeDasharray="2 2"
                strokeWidth="1"
              />
              {activePoint && (
                <circle
                  cx={getX(hoverIndex)}
                  cy={getY(activePoint.estimatedPrice || activePoint.close)}
                  r="5"
                  fill="#ffffff"
                  stroke="#3b82f6"
                  strokeWidth="2"
                />
              )}
            </g>
          )}

          {/* RSI Oscillator Sub-Chart Panel (If enabled) */}
          {indicators.rsi && (
            <g transform={`translate(0, ${mainHeight + 10})`}>
              <rect x="10" y="0" width={svgWidth - 60} height={rsiHeight} fill="#0a0a0a" rx="4" />
              {/* 70 / 30 guide lines */}
              <line x1="10" y1={rsiHeight * 0.3} x2={svgWidth - 60} y2={rsiHeight * 0.3} stroke="#ef4444" strokeDasharray="3 3" strokeWidth="0.8" />
              <text x={svgWidth - 55} y={rsiHeight * 0.3 + 3} fill="#ef4444" fontSize="8" fontFamily="monospace">70 (Overbought)</text>
              <line x1="10" y1={rsiHeight * 0.7} x2={svgWidth - 60} y2={rsiHeight * 0.7} stroke="#10b981" strokeDasharray="3 3" strokeWidth="0.8" />
              <text x={svgWidth - 55} y={rsiHeight * 0.7 + 3} fill="#10b981" fontSize="8" fontFamily="monospace">30 (Oversold)</text>

              {/* RSI Curve */}
              {historicalOnly.length > 0 && (
                <path
                  d={historicalOnly
                    .map((p, i) => {
                      if (p.rsi === undefined) return '';
                      const x = getX(i);
                      const y = rsiHeight - (p.rsi / 100) * rsiHeight;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    })
                    .filter(Boolean)
                    .join(' ')}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.5"
                />
              )}
              <text x="16" y="14" fill="#a3a3a3" fontSize="9" fontWeight="bold">RSI (14)</text>
            </g>
          )}
        </svg>
      </div>

      {/* AI Chart Explanation Drawer */}
      {chartExplanation && (
        <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-500/30 text-neutral-200 text-xs space-y-2 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-blue-300">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>NEXORA Automated Chart Diagnostic</span>
            </div>
            <button
              onClick={() => setChartExplanation(null)}
              className="text-neutral-400 hover:text-white text-xs px-2 py-0.5 rounded bg-neutral-800"
            >
              Dismiss
            </button>
          </div>
          <p className="leading-relaxed whitespace-pre-line text-neutral-300">
            {chartExplanation}
          </p>
        </div>
      )}
    </div>
  );
};
