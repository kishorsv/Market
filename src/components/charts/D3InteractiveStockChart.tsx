import React, { useState, useEffect, useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as d3 from 'd3';
import { useApp } from '../../context/AppContext';
import { PricePoint, PredictionPoint, TimeFrame, ChartType } from '../../types/stock';
import { api } from '../../services/api';
import {
  CandlestickChart as CandleIcon,
  LineChart as LineIcon,
  AreaChart as AreaIcon,
  Sparkles,
  Sliders,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Database,
  ShieldAlert,
  BarChart3,
  Calendar,
  Activity,
  Layers,
  HelpCircle,
  Maximize2,
  Download,
  Save,
  Check,
} from 'lucide-react';

export interface ChartExportHandle {
  downloadPNG: () => Promise<void>;
  isExporting: boolean;
}

export interface D3ChartProps {
  history?: PricePoint[];
  forecastPoints?: PredictionPoint[];
  symbol: string;
  currency?: string;
  onExplainChart?: () => void;
}

interface ParsedPoint extends PricePoint {
  parsedDate: Date;
  isForecast?: boolean;
  estimatedPrice?: number;
  upperBand80?: number;
  lowerBand80?: number;
  upperBand95?: number;
  lowerBand95?: number;
  volMA20?: number;
}

const formatVolume = (v: number): string => {
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
  return `${Math.round(v)}`;
};

export const D3InteractiveStockChart = forwardRef<ChartExportHandle, D3ChartProps>(({
  history: propHistory,
  forecastPoints = [],
  symbol,
  currency = 'USD',
  onExplainChart,
}, ref) => {
  const {
    timeframe,
    setTimeframe,
    chartType,
    setChartType,
    indicators,
    toggleIndicator,
    addNotification,
    saveChartSettings,
    lastSavedSettingsTime,
    hasSavedSettings,
  } = useApp();

  // Local state for direct backend fetching and timeframe customization
  const [backendHistory, setBackendHistory] = useState<PricePoint[] | null>(null);
  const [isFetchingBackend, setIsFetchingBackend] = useState<boolean>(false);
  const [backendFetchTime, setBackendFetchTime] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // AI Explain Chart modal state
  const [isExplaining, setIsExplaining] = useState(false);
  const [chartExplanation, setChartExplanation] = useState<string | null>(null);

  // Volume Overlay settings with localStorage persistence
  const [showVolMA, setShowVolMA] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('nexora_chart_settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.showVolMA === 'boolean') return parsed.showVolMA;
      }
    } catch (e) {}
    return true;
  });

  // Settings Save visual feedback state
  const [isSettingsSaved, setIsSettingsSaved] = useState<boolean>(false);

  const handleSaveSettings = useCallback(() => {
    const success = saveChartSettings({
      showVolMA,
      timeframe,
      chartType,
      indicators,
    });
    if (success) {
      setIsSettingsSaved(true);
      setTimeout(() => setIsSettingsSaved(false), 2500);
    }
  }, [saveChartSettings, showVolMA, timeframe, chartType, indicators]);

  // High-Resolution PNG Export state
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // SVG & Container Dimensions
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(900);

  // Zoom Transform state
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Hover Crosshair state
  const [hoveredPoint, setHoveredPoint] = useState<ParsedPoint | null>(null);
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);

  // Days needed based on timeframe
  const timeframeDaysMap: Record<TimeFrame, number> = {
    '1D': 30, // API minimum is 30 days
    '1W': 30,
    '1M': 45,
    '3M': 90,
    '6M': 180,
    '1Y': 365,
    '5Y': 1825,
    'ALL': 1825,
  };

  // Direct backend API fetch for historical data
  const fetchHistoricalDataFromAPI = useCallback(
    async (targetDays?: number) => {
      setIsFetchingBackend(true);
      setFetchError(null);
      const days = targetDays || timeframeDaysMap[timeframe] || 365;
      try {
        const start = performance.now();
        const data = await api.getStockHistory(symbol, days);
        const duration = Math.round(performance.now() - start);
        setBackendHistory(data);
        setBackendFetchTime(`${duration}ms • ${new Date().toLocaleTimeString()}`);
      } catch (err: any) {
        console.error('Failed to fetch stock history from backend API:', err);
        setFetchError(err?.message || 'Failed to fetch historical data from backend');
      } finally {
        setIsFetchingBackend(false);
      }
    },
    [symbol, timeframe]
  );

  // Fetch when symbol or high-depth timeframe changes
  useEffect(() => {
    // If timeframe is 5Y or ALL, ensure we have full depth from backend
    if (timeframe === '5Y' || timeframe === 'ALL') {
      fetchHistoricalDataFromAPI(1825);
    } else if (!backendHistory && (!propHistory || propHistory.length === 0)) {
      fetchHistoricalDataFromAPI();
    }
  }, [symbol, timeframe, fetchHistoricalDataFromAPI]);

  // Primary dataset: backend history if freshly loaded, else propHistory
  const activeRawHistory = useMemo(() => {
    if (backendHistory && backendHistory.length > 0) return backendHistory;
    return propHistory || [];
  }, [backendHistory, propHistory]);

  // Filter dataset according to timeframe
  const filteredHistory = useMemo(() => {
    if (!activeRawHistory || activeRawHistory.length === 0) return [];
    const countMap: Record<TimeFrame, number> = {
      '1D': 1,
      '1W': 5,
      '1M': 22,
      '3M': 65,
      '6M': 130,
      '1Y': 252,
      '5Y': 1260,
      'ALL': activeRawHistory.length,
    };
    const count = countMap[timeframe] || 130;
    return activeRawHistory.slice(-count);
  }, [activeRawHistory, timeframe]);

  // Prepare points with parsed Date objects and attached forecast points
  const combinedPoints: ParsedPoint[] = useMemo(() => {
    const points: ParsedPoint[] = filteredHistory.map((h, idx) => {
      // Add T00:00:00 to avoid timezone offset
      const dateStr = h.timestamp.includes('T') ? h.timestamp : `${h.timestamp}T00:00:00`;
      // Calculate 20-period Volume Moving Average
      const windowStart = Math.max(0, idx - 19);
      const slice = filteredHistory.slice(windowStart, idx + 1);
      const sumVol = slice.reduce((acc, curr) => acc + (curr.volume || 0), 0);
      const volMA20 = Math.round(sumVol / slice.length);

      return {
        ...h,
        parsedDate: new Date(dateStr),
        isForecast: false,
        volMA20,
      };
    });

    if (forecastPoints && forecastPoints.length > 0) {
      const future = forecastPoints.slice(1).map((f) => {
        const dateStr = f.date.includes('T') ? f.date : `${f.date}T00:00:00`;
        return {
          timestamp: f.date,
          parsedDate: new Date(dateStr),
          open: f.estimatedPrice,
          high: f.upperBand95 || f.estimatedPrice,
          low: f.lowerBand95 || f.estimatedPrice,
          close: f.estimatedPrice,
          volume: 0,
          isForecast: true,
          estimatedPrice: f.estimatedPrice,
          upperBand80: f.upperBand80,
          lowerBand80: f.lowerBand80,
          upperBand95: f.upperBand95,
          lowerBand95: f.lowerBand95,
        };
      });
      points.push(...future);
    }
    return points;
  }, [filteredHistory, forecastPoints]);

  const historicalOnly = useMemo(() => combinedPoints.filter((p) => !p.isForecast), [combinedPoints]);
  const forecastStartIndex = Math.max(0, historicalOnly.length - 1);

  // Performance calculations for HUD
  const performanceStats = useMemo(() => {
    if (historicalOnly.length === 0) return null;
    const first = historicalOnly[0];
    const last = historicalOnly[historicalOnly.length - 1];
    const change = last.close - first.close;
    const changePercent = first.close !== 0 ? (change / first.close) * 100 : 0;
    let high = -Infinity;
    let low = Infinity;
    let totalVol = 0;

    historicalOnly.forEach((p) => {
      if (p.high > high) high = p.high;
      if (p.low < low) low = p.low;
      totalVol += p.volume || 0;
    });

    return {
      firstPrice: first.close,
      lastPrice: last.close,
      change,
      changePercent,
      periodHigh: high === -Infinity ? last.close : high,
      periodLow: low === Infinity ? last.close : low,
      avgVolume: Math.round(totalVol / historicalOnly.length),
      barsCount: historicalOnly.length,
      isPositive: change >= 0,
    };
  }, [historicalOnly]);

  // Responsive container observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(Math.floor(entry.contentRect.width));
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Layout Dimensions
  const margins = { top: 20, right: 65, bottom: 28, left: 16 };
  const mainChartHeight = 360;
  const volumeOverlayHeight = 78;
  const volumeBaseY = mainChartHeight - margins.bottom;
  const volumeTopY = volumeBaseY - volumeOverlayHeight;
  const rsiPanelHeight = indicators.rsi ? 90 : 0;
  const rsiGap = indicators.rsi ? 16 : 0;
  const totalHeight = mainChartHeight + rsiPanelHeight + rsiGap + margins.top + margins.bottom;

  // Compute Base D3 Scales
  const { xScale, yScale, volScale, rsiYScale, minPrice, maxPrice, maxVol } = useMemo(() => {
    if (combinedPoints.length === 0) {
      const now = new Date();
      return {
        xScale: d3.scaleTime().domain([now, now]).range([margins.left, containerWidth - margins.right]),
        yScale: d3.scaleLinear().domain([0, 100]).range([mainChartHeight - margins.bottom, margins.top]),
        volScale: d3.scaleLinear().domain([0, 1000]).range([volumeBaseY, volumeTopY]),
        rsiYScale: d3.scaleLinear().domain([0, 100]).range([totalHeight - margins.bottom, totalHeight - rsiPanelHeight]),
        minPrice: 0,
        maxPrice: 100,
        maxVol: 1000,
      };
    }

    // X Domain
    const xExtent = d3.extent(combinedPoints, (d) => d.parsedDate) as [Date, Date];
    const xSc = d3.scaleTime().domain(xExtent).range([margins.left, containerWidth - margins.right]);

    // Y Domain (Price)
    let yMin = Infinity;
    let yMax = -Infinity;
    let highestVol = 0;

    combinedPoints.forEach((p) => {
      const candidates = [
        p.low,
        p.high,
        p.close,
        p.open,
        p.lowerBand95,
        p.upperBand95,
        p.bbLower,
        p.bbUpper,
      ].filter((v): v is number => typeof v === 'number' && !isNaN(v));

      candidates.forEach((val) => {
        if (val < yMin) yMin = val;
        if (val > yMax) yMax = val;
      });

      if (p.volume && p.volume > highestVol) highestVol = p.volume;
    });

    if (yMin === Infinity) yMin = 0;
    if (yMax === -Infinity) yMax = 100;
    const padding = (yMax - yMin) * 0.08 || 2;
    const ySc = d3
      .scaleLinear()
      .domain([Math.max(0, yMin - padding), yMax + padding])
      .range([mainChartHeight - margins.bottom, margins.top]);

    // Volume Scale (mapped specifically to the bottom volumeOverlayHeight px of the main chart)
    const vSc = d3
      .scaleLinear()
      .domain([0, (highestVol || 1000000) * 1.15])
      .range([volumeBaseY, volumeTopY]);

    // RSI Scale
    const rSc = d3
      .scaleLinear()
      .domain([0, 100])
      .range([totalHeight - margins.bottom, mainChartHeight + margins.top + rsiGap]);

    return {
      xScale: xSc,
      yScale: ySc,
      volScale: vSc,
      rsiYScale: rSc,
      minPrice: Math.max(0, yMin - padding),
      maxPrice: yMax + padding,
      maxVol: highestVol,
    };
  }, [combinedPoints, containerWidth, mainChartHeight, margins, totalHeight, rsiPanelHeight, rsiGap, volumeBaseY, volumeTopY]);

  // Volume Axis Ticks for Right Scale
  const volumeTicks = useMemo(() => {
    if (!maxVol || maxVol <= 0) return [];
    return [
      { val: maxVol, y: volScale(maxVol), label: formatVolume(maxVol) },
      { val: maxVol * 0.5, y: volScale(maxVol * 0.5), label: formatVolume(maxVol * 0.5) },
    ];
  }, [maxVol, volScale]);

  // Rescaled X Scale based on D3 Zoom Transform
  const currentXScale = useMemo(() => {
    return zoomTransform.rescaleX(xScale);
  }, [zoomTransform, xScale]);

  // Set up D3 Zoom Behavior
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    if (!svg.node()) return;

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 10])
      .translateExtent([
        [margins.left, 0],
        [containerWidth - margins.right, totalHeight],
      ])
      .extent([
        [margins.left, 0],
        [containerWidth - margins.right, totalHeight],
      ])
      .on('zoom', (event) => {
        setZoomTransform(event.transform);
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    return () => {
      svg.on('.zoom', null);
    };
  }, [containerWidth, totalHeight, margins]);

  // Reset Zoom handler
  const handleResetZoom = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(450)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  // Zoom In / Out Buttons
  const handleZoomBy = (factor: number) => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(300)
        .call(zoomBehaviorRef.current.scaleBy, factor);
    }
  };

  // D3 Area & Line Generators
  const { areaPath, linePath, forecastLinePath, cone95Path, cone80Path, sma20Path, sma50Path, bbAreaPath, rsiPath, volMAPath } = useMemo(() => {
    if (historicalOnly.length === 0) {
      return {
        areaPath: '',
        linePath: '',
        forecastLinePath: '',
        cone95Path: '',
        cone80Path: '',
        sma20Path: '',
        sma50Path: '',
        bbAreaPath: '',
        rsiPath: '',
        volMAPath: '',
      };
    }

    // Historical Area Generator
    const areaGen = d3
      .area<ParsedPoint>()
      .x((d) => currentXScale(d.parsedDate))
      .y0(mainChartHeight - margins.bottom)
      .y1((d) => yScale(d.close))
      .curve(d3.curveMonotoneX);

    // Historical Line Generator
    const lineGen = d3
      .line<ParsedPoint>()
      .x((d) => currentXScale(d.parsedDate))
      .y((d) => yScale(d.close))
      .curve(d3.curveMonotoneX);

    // SMA20 Line Generator
    const sma20Gen = d3
      .line<ParsedPoint>()
      .defined((d) => typeof d.sma20 === 'number' && !isNaN(d.sma20))
      .x((d) => currentXScale(d.parsedDate))
      .y((d) => yScale(d.sma20!))
      .curve(d3.curveMonotoneX);

    // SMA50 Line Generator
    const sma50Gen = d3
      .line<ParsedPoint>()
      .defined((d) => typeof d.sma50 === 'number' && !isNaN(d.sma50))
      .x((d) => currentXScale(d.parsedDate))
      .y((d) => yScale(d.sma50!))
      .curve(d3.curveMonotoneX);

    // Bollinger Band Area Ribbon
    const bbAreaGen = d3
      .area<ParsedPoint>()
      .defined((d) => typeof d.bbUpper === 'number' && typeof d.bbLower === 'number')
      .x((d) => currentXScale(d.parsedDate))
      .y0((d) => yScale(d.bbLower!))
      .y1((d) => yScale(d.bbUpper!))
      .curve(d3.curveMonotoneX);

    // RSI Line Generator
    const rsiGen = d3
      .line<ParsedPoint>()
      .defined((d) => typeof d.rsi === 'number' && !isNaN(d.rsi))
      .x((d) => currentXScale(d.parsedDate))
      .y((d) => rsiYScale(d.rsi!))
      .curve(d3.curveMonotoneX);

    // Forecast Path & Confidence Cones
    let fcLine = '';
    let c95 = '';
    let c80 = '';

    if (combinedPoints.length > historicalOnly.length) {
      const forecastSlice = combinedPoints.slice(forecastStartIndex);

      const fcGen = d3
        .line<ParsedPoint>()
        .x((d) => currentXScale(d.parsedDate))
        .y((d) => yScale(d.estimatedPrice || d.close))
        .curve(d3.curveMonotoneX);
      fcLine = fcGen(forecastSlice) || '';

      // 95% Confidence Cone Area
      const cone95Gen = d3
        .area<ParsedPoint>()
        .x((d) => currentXScale(d.parsedDate))
        .y0((d) => yScale(d.lowerBand95 || d.close))
        .y1((d) => yScale(d.upperBand95 || d.close))
        .curve(d3.curveMonotoneX);
      c95 = cone95Gen(forecastSlice) || '';

      // 80% Confidence Cone Area
      const cone80Gen = d3
        .area<ParsedPoint>()
        .x((d) => currentXScale(d.parsedDate))
        .y0((d) => yScale(d.lowerBand80 || d.close))
        .y1((d) => yScale(d.upperBand80 || d.close))
        .curve(d3.curveMonotoneX);
      c80 = cone80Gen(forecastSlice) || '';
    }

    // 20-Period Volume Moving Average Line Generator
    const volMAGen = d3
      .line<ParsedPoint>()
      .defined((d) => typeof d.volMA20 === 'number' && !isNaN(d.volMA20) && d.volMA20 > 0)
      .x((d) => currentXScale(d.parsedDate))
      .y((d) => volScale(d.volMA20!))
      .curve(d3.curveMonotoneX);

    return {
      areaPath: areaGen(historicalOnly) || '',
      linePath: lineGen(historicalOnly) || '',
      forecastLinePath: fcLine,
      cone95Path: c95,
      cone80Path: c80,
      sma20Path: sma20Gen(historicalOnly) || '',
      sma50Path: sma50Gen(historicalOnly) || '',
      bbAreaPath: bbAreaGen(historicalOnly) || '',
      rsiPath: rsiGen(historicalOnly) || '',
      volMAPath: volMAGen(historicalOnly) || '',
    };
  }, [historicalOnly, combinedPoints, currentXScale, yScale, rsiYScale, volScale, mainChartHeight, margins, forecastStartIndex]);

  // Compute D3 X Axis Ticks
  const xTicks = useMemo(() => {
    const tickCount = Math.max(4, Math.floor(containerWidth / 110));
    const dates = currentXScale.ticks(tickCount);

    // Format depending on duration
    const formatYear = d3.timeFormat("%b '%y");
    const formatDate = d3.timeFormat('%b %d');
    const formatTime = d3.timeFormat('%H:%M');

    return dates.map((date) => {
      let label = formatDate(date);
      if (timeframe === '5Y' || timeframe === 'ALL') {
        label = formatYear(date);
      } else if (timeframe === '1D') {
        label = formatTime(date);
      }
      return {
        x: currentXScale(date),
        label,
        date,
      };
    });
  }, [currentXScale, containerWidth, timeframe]);

  // Compute D3 Y Axis Ticks (Price)
  const yTicks = useMemo(() => {
    const ticks = yScale.ticks(6);
    return ticks.map((price) => ({
      y: yScale(price),
      label: `$${price.toFixed(price < 10 ? 2 : 1)}`,
      price,
    }));
  }, [yScale]);

  // Interactive Hover Handler using D3 Bisector
  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current || combinedPoints.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    if (pointerX < margins.left || pointerX > containerWidth - margins.right) {
      setHoveredPoint(null);
      setHoverCoords(null);
      return;
    }

    // Invert X position to Date
    const hoveredDate = currentXScale.invert(pointerX);

    // Find nearest point via D3 Bisector
    const bisectDate = d3.bisector((d: ParsedPoint) => d.parsedDate).center;
    const idx = bisectDate(combinedPoints, hoveredDate);
    const point = combinedPoints[idx];

    if (point) {
      setHoveredPoint(point);
      setHoverCoords({
        x: currentXScale(point.parsedDate),
        y: yScale(point.estimatedPrice || point.close),
      });
    }
  };

  const handlePointerLeave = () => {
    setHoveredPoint(null);
    setHoverCoords(null);
  };

  // AI Chart Diagnosis Handler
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

  // Dynamic candle width calculation taking zoom into account
  const candleBarWidth = useMemo(() => {
    if (combinedPoints.length === 0) return 6;
    const count = Math.max(1, historicalOnly.length);
    const availableWidth = (containerWidth - margins.left - margins.right) * zoomTransform.k;
    const raw = (availableWidth / count) * 0.72;
    return Math.max(2, Math.min(26, raw));
  }, [combinedPoints.length, historicalOnly.length, containerWidth, margins, zoomTransform.k]);

  // Active Point to inspect (hovered point or latest historical point)
  const inspectPoint = hoveredPoint || (historicalOnly.length > 0 ? historicalOnly[historicalOnly.length - 1] : null);

  // Volume Activity metrics for inspected point
  const volActivityStats = useMemo(() => {
    if (!inspectPoint || inspectPoint.volume === undefined || inspectPoint.isForecast) return null;
    const vol = inspectPoint.volume;
    const baseAvg = inspectPoint.volMA20 || performanceStats?.avgVolume || 1;
    const ratio = baseAvg > 0 ? vol / baseAvg : 1;
    const pctDiff = ((vol - baseAvg) / baseAvg) * 100;
    const turnover = inspectPoint.close ? vol * inspectPoint.close : null;

    let activityLabel = 'Normal Vol';
    let activityBadge = 'text-neutral-400 bg-neutral-800/80 border-neutral-700';

    if (ratio >= 1.5) {
      activityLabel = 'Volume Spike ⚡';
      activityBadge = 'text-amber-300 bg-amber-500/20 border-amber-500/40 font-bold shadow-sm';
    } else if (ratio >= 1.15) {
      activityLabel = 'High Activity ↑';
      activityBadge = 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40 font-semibold';
    } else if (ratio <= 0.7) {
      activityLabel = 'Low Activity ↓';
      activityBadge = 'text-rose-300 bg-rose-500/20 border-rose-500/40 font-semibold';
    }

    return {
      vol,
      baseAvg,
      ratio,
      pctDiff,
      turnover,
      activityLabel,
      activityBadge,
    };
  }, [inspectPoint, performanceStats?.avgVolume]);

  // High-Resolution PNG Export
  const downloadPNG = useCallback(async () => {
    if (!svgRef.current) {
      addNotification({
        type: 'system',
        title: 'Export Failed',
        message: 'Chart element not found for image generation.',
      });
      return;
    }

    setIsExporting(true);

    try {
      const svgElement = svgRef.current;
      const svgWidth = containerWidth || svgElement.clientWidth || 1000;
      const svgHeight = totalHeight || svgElement.clientHeight || 450;

      // Clone SVG to modify safely without disrupting active DOM
      const svgClone = svgElement.cloneNode(true) as SVGSVGElement;

      // Remove interactive crosshairs or hover artifacts from export
      const crosshair = svgClone.querySelector('.crosshair-layer');
      if (crosshair) crosshair.remove();

      // Ensure explicit attributes for rasterization
      svgClone.setAttribute('width', String(svgWidth));
      svgClone.setAttribute('height', String(svgHeight));
      svgClone.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
      svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

      // Inject styling for clean typography inside SVG clone
      const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      styleEl.textContent = `
        text { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace, system-ui, sans-serif; }
        .y-gridlines, .x-gridlines { stroke: #262626; stroke-dasharray: 3 3; }
      `;
      svgClone.insertBefore(styleEl, svgClone.firstChild);

      // Serialize SVG
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgClone);

      // Setup High-Resolution Offscreen Canvas (Scale factor 2.5x for crisp Retina/4K output)
      const scale = 2.5;
      const headerH = 76;
      const footerH = 34;
      const totalCanvasW = Math.round(svgWidth * scale);
      const totalCanvasH = Math.round((svgHeight + headerH + footerH) * scale);

      const canvas = document.createElement('canvas');
      canvas.width = totalCanvasW;
      canvas.height = totalCanvasH;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Canvas 2D context could not be initialized.');
      }

      // Configure high quality scaling
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.scale(scale, scale);

      // 1. Draw Deep Warm Obsidian Gradient Background
      const bgGradient = ctx.createLinearGradient(0, 0, 0, svgHeight + headerH + footerH);
      bgGradient.addColorStop(0, '#101211');
      bgGradient.addColorStop(0.5, '#0B0C0B');
      bgGradient.addColorStop(1, '#080908');
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, svgWidth, svgHeight + headerH + footerH);

      // 2. Draw Subtle Outer Border
      ctx.strokeStyle = '#262C28';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, svgWidth - 1, svgHeight + headerH + footerH - 1);

      // 3. Draw Header Section
      ctx.strokeStyle = '#262C28';
      ctx.beginPath();
      ctx.moveTo(0, headerH);
      ctx.lineTo(svgWidth, headerH);
      ctx.stroke();

      // Header Brand Accent Line (Gold to Jade-Teal gradient)
      const accentGrad = ctx.createLinearGradient(0, 0, 240, 0);
      accentGrad.addColorStop(0, '#D4A853');
      accentGrad.addColorStop(1, '#14B8A6');
      ctx.fillStyle = accentGrad;
      ctx.fillRect(0, 0, svgWidth, 3);

      // Symbol Title
      ctx.fillStyle = '#F4F3EE';
      ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(symbol, 20, 36);

      // Currency Badge
      const symWidth = ctx.measureText(symbol).width;
      ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#D4A853';
      ctx.fillText(currency, 20 + symWidth + 8, 33);

      // Price & Performance stats
      if (performanceStats) {
        const lastPriceStr = `$${(performanceStats.lastPrice ?? 0).toFixed(2)}`;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px monospace';
        const priceX = 20;
        const priceY = 60;
        ctx.fillText(lastPriceStr, priceX, priceY);

        const changeSign = performanceStats.isPositive ? '+' : '';
        const changeStr = `${changeSign}$${(performanceStats.change ?? 0).toFixed(2)} (${changeSign}${(performanceStats.changePercent ?? 0).toFixed(2)}%)`;
        ctx.fillStyle = performanceStats.isPositive ? '#10b981' : '#f43f5e';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(changeStr, priceX + ctx.measureText(lastPriceStr).width + 12, priceY);
      }

      // Timeframe & Chart Type Tag (Top Right)
      ctx.textAlign = 'right';
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
      const modeText = `${timeframe} • ${chartType.toUpperCase()}`;
      ctx.fillText(modeText, svgWidth - 20, 32);

      // Active Indicators Tag
      const activeIndList: string[] = [];
      if (indicators.sma20) activeIndList.push('SMA 20');
      if (indicators.sma50) activeIndList.push('SMA 50');
      if (indicators.bollinger) activeIndList.push('Bollinger Bands');
      if (indicators.volume) activeIndList.push(showVolMA ? 'Vol (20-MA)' : 'Volume');
      if (indicators.rsi) activeIndList.push('RSI 14');
      if (forecastPoints && forecastPoints.length > 0) activeIndList.push('AI Forecast 95% CI');

      const indSummary = activeIndList.length > 0 ? activeIndList.join(' | ') : 'Pure Price Action';
      ctx.font = '11px monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText(indSummary, svgWidth - 20, 56);
      ctx.textAlign = 'left';

      // 4. Load SVG into Image and Draw onto Offscreen Canvas
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
          try {
            // Draw chart SVG content in the center
            ctx.drawImage(img, 0, headerH, svgWidth, svgHeight);
            URL.revokeObjectURL(blobUrl);

            // 5. Draw Footer Section
            const footerY = headerH + svgHeight;
            ctx.strokeStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(0, footerY);
            ctx.lineTo(svgWidth, footerY);
            ctx.stroke();

            ctx.fillStyle = '#64748b';
            ctx.font = '10px system-ui, -apple-system, sans-serif';
            ctx.fillText('STOCK INTELLIGENCE PLATFORM • D3.JS INTERACTIVE ENGINE', 20, footerY + 21);

            ctx.textAlign = 'right';
            const timestampStr = new Date().toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            ctx.fillText(`Exported: ${timestampStr} • High-Res PNG (2.5x)`, svgWidth - 20, footerY + 21);
            ctx.textAlign = 'left';

            // 6. Convert Canvas to PNG Blob and Trigger Download
            canvas.toBlob((pngBlob) => {
              if (!pngBlob) {
                const dataUrl = canvas.toDataURL('image/png');
                const downloadLink = document.createElement('a');
                downloadLink.download = `${symbol}_chart_${timeframe.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.png`;
                downloadLink.href = dataUrl;
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
                resolve();
                return;
              }

              const pngUrl = URL.createObjectURL(pngBlob);
              const downloadLink = document.createElement('a');
              downloadLink.download = `${symbol}_chart_${timeframe.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.png`;
              downloadLink.href = pngUrl;
              document.body.appendChild(downloadLink);
              downloadLink.click();
              document.body.removeChild(downloadLink);

              setTimeout(() => {
                URL.revokeObjectURL(pngUrl);
              }, 2000);

              resolve();
            }, 'image/png');
          } catch (err) {
            reject(err);
          }
        };

        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          reject(new Error('Failed to rasterize SVG image element.'));
        };

        img.src = blobUrl;
      });

      addNotification({
        type: 'system',
        title: 'Chart Downloaded',
        message: `High-resolution PNG for ${symbol} (${timeframe}) was exported successfully.`,
      });
    } catch (error: any) {
      console.error('PNG export failed:', error);
      addNotification({
        type: 'system',
        title: 'Export Error',
        message: error?.message || 'Could not export chart as PNG.',
      });
    } finally {
      setIsExporting(false);
    }
  }, [
    containerWidth,
    totalHeight,
    symbol,
    currency,
    performanceStats,
    timeframe,
    chartType,
    indicators,
    showVolMA,
    forecastPoints,
    addNotification,
  ]);

  useImperativeHandle(
    ref,
    () => ({
      downloadPNG,
      isExporting,
    }),
    [downloadPNG, isExporting]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xl relative flex flex-col gap-4"
    >
      {/* 1. Header Toolbar: Mode Selector, Timeframes, Indicators, Backend Sync Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 pb-4">
        {/* Left: Chart Mode & Technical Indicator Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Type Selector (Candlestick / Area / Line) */}
          <div className="flex items-center bg-neutral-950 p-1 rounded-xl border border-neutral-800 shadow-inner">
            <button
              id="chart-mode-candlestick-btn"
              onClick={() => setChartType('candlestick')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                chartType === 'candlestick'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="D3 Candlestick OHLC Chart"
            >
              <CandleIcon className="w-3.5 h-3.5" />
              <span>Candles</span>
            </button>
            <button
              id="chart-mode-area-btn"
              onClick={() => setChartType('area')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                chartType === 'area'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="D3 Gradient Area Chart"
            >
              <AreaIcon className="w-3.5 h-3.5" />
              <span>Area</span>
            </button>
            <button
              id="chart-mode-line-btn"
              onClick={() => setChartType('line')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                chartType === 'line'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="D3 Technical Line Chart"
            >
              <LineIcon className="w-3.5 h-3.5" />
              <span>Line</span>
            </button>
          </div>

          {/* D3 Indicator Pills */}
          <div className="hidden sm:flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
            <button
              id="toggle-sma20-btn"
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
              id="toggle-sma50-btn"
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
              id="toggle-bollinger-btn"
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
              id="toggle-volume-btn"
              onClick={() => toggleIndicator('volume')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                indicators.volume
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-semibold shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Toggle Volume Overlay at bottom of candlestick chart"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Vol Overlay</span>
            </button>
            {indicators.volume && (
              <button
                id="toggle-vol-ma-btn"
                onClick={() => setShowVolMA((prev) => !prev)}
                className={`px-1.5 py-1 rounded-md text-[10px] font-mono transition-colors ${
                  showVolMA
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-semibold'
                    : 'text-neutral-500 hover:text-neutral-300'
                }`}
                title="Toggle 20-Period Volume Moving Average Line"
              >
                20-MA
              </button>
            )}
            <button
              id="toggle-rsi-btn"
              onClick={() => toggleIndicator('rsi')}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                indicators.rsi
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              RSI (14)
            </button>
          </div>
        </div>

        {/* Right: Timeframe Switcher & Zoom / AI Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Presets */}
          <div className="flex items-center bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
            {(['1W', '1M', '3M', '6M', '1Y', '5Y', 'ALL'] as TimeFrame[]).map((tf) => (
              <button
                key={tf}
                id={`timeframe-${tf.toLowerCase()}-btn`}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-lg font-mono text-xs transition-all ${
                  timeframe === tf
                    ? 'bg-neutral-800 text-ink font-bold shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* D3 Zoom Controls */}
          <div className="flex items-center gap-0.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
            <button
              onClick={() => handleZoomBy(1.3)}
              className="p-1 rounded-lg text-neutral-400 hover:text-ink hover:bg-neutral-800 transition-colors"
              title="Zoom In (+)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleZoomBy(0.75)}
              className="p-1 rounded-lg text-neutral-400 hover:text-ink hover:bg-neutral-800 transition-colors"
              title="Zoom Out (-)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            {zoomTransform.k !== 1 && (
              <button
                onClick={handleResetZoom}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono text-cyan-400 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 flex items-center gap-1 transition-all"
                title="Reset Zoom Scale (1x)"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Backend API Refresh Button */}
          <button
            onClick={() => fetchHistoricalDataFromAPI()}
            disabled={isFetchingBackend}
            className="p-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-ink transition-all disabled:opacity-50"
            title="Refresh Historical Performance Data from Backend API (/api/stocks/:symbol/history)"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingBackend ? 'animate-spin text-blue-400' : ''}`} />
          </button>

          {/* Save Settings Button */}
          <button
            id="chart-save-settings-btn"
            onClick={handleSaveSettings}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-sm transition-all active:scale-95 ${
              isSettingsSaved
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-neutral-950 hover:bg-neutral-800 border-neutral-800 text-neutral-300 hover:text-white'
            }`}
            title="Save your preferred technical indicators and chart view state in local storage"
          >
            {isSettingsSaved ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Save className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span className="hidden sm:inline">{isSettingsSaved ? 'Saved!' : 'Save Settings'}</span>
          </button>

          {/* Download Chart PNG Button */}
          <button
            id="chart-download-png-btn"
            onClick={downloadPNG}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-ink text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
            title="Download high-resolution PNG image of current chart view"
          >
            <Download className={`w-3.5 h-3.5 ${isExporting ? 'animate-bounce text-cyan-400' : 'text-cyan-400'}`} />
            <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Download Chart'}</span>
          </button>

          {/* AI Explain My Chart Button */}
          <button
            onClick={handleExplainChartClick}
            disabled={isExplaining}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isExplaining ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">{isExplaining ? 'Diagnosing...' : 'Explain Chart'}</span>
          </button>
        </div>
      </div>

      {/* 2. Real-Time HUD / D3 Bisector Data Ribbon */}
      <div className="flex flex-wrap items-center justify-between text-xs font-mono bg-neutral-950/80 p-3 rounded-xl border border-neutral-800/80 gap-3">
        {inspectPoint ? (
          <>
            {/* Left: Timestamp & OHLC */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-neutral-400 font-semibold flex items-center gap-1">
                <Calendar className="w-3 h-3 text-blue-400" />
                {inspectPoint.timestamp}
              </span>

              {inspectPoint.isForecast ? (
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold animate-pulse">
                  AI PROJECTION POINT
                </span>
              ) : (
                <>
                  <span className="text-neutral-300">
                    O: <span className="text-ink font-semibold">${inspectPoint.open?.toFixed(2)}</span>
                  </span>
                  <span className="text-neutral-300">
                    H: <span className="text-emerald-400 font-semibold">${inspectPoint.high?.toFixed(2)}</span>
                  </span>
                  <span className="text-neutral-300">
                    L: <span className="text-rose-400 font-semibold">${inspectPoint.low?.toFixed(2)}</span>
                  </span>
                  <span className="text-neutral-300">
                    C: <span className="text-ink font-bold">${inspectPoint.close?.toFixed(2) ?? '0.00'}</span>
                  </span>
                  {inspectPoint.changePercent !== undefined && (
                    <span
                      className={`font-bold ${
                        inspectPoint.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {inspectPoint.changePercent >= 0 ? '+' : ''}
                      {inspectPoint.changePercent.toFixed(2)}%
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Right: Technicals or Confidence Intervals */}
            <div className="flex flex-wrap items-center gap-3 text-neutral-400 text-[11px]">
              {inspectPoint.isForecast ? (
                <>
                  <span className="text-cyan-400 font-bold">
                    Target: ${inspectPoint.estimatedPrice?.toFixed(2)}
                  </span>
                  <span className="text-neutral-300">
                    80% CI: ${inspectPoint.lowerBand80?.toFixed(2)} - ${inspectPoint.upperBand80?.toFixed(2)}
                  </span>
                  <span className="text-neutral-300">
                    95% CI: ${inspectPoint.lowerBand95?.toFixed(2)} - ${inspectPoint.upperBand95?.toFixed(2)}
                  </span>
                </>
              ) : (
                <>
                  {indicators.sma20 && inspectPoint.sma20 != null && (
                    <span className="text-blue-400">SMA20: ${(inspectPoint.sma20 ?? 0).toFixed(2)}</span>
                  )}
                  {indicators.sma50 && inspectPoint.sma50 != null && (
                    <span className="text-amber-400">SMA50: ${(inspectPoint.sma50 ?? 0).toFixed(2)}</span>
                  )}
                  {indicators.rsi && inspectPoint.rsi != null && (
                    <span
                      className={`font-semibold ${
                        inspectPoint.rsi >= 70 ? 'text-rose-400' : inspectPoint.rsi <= 30 ? 'text-emerald-400' : 'text-neutral-300'
                      }`}
                    >
                      RSI: {(inspectPoint.rsi ?? 0).toFixed(1)}
                    </span>
                  )}
                  {indicators.volume && volActivityStats && (
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px]">
                      <BarChart3 className="w-3 h-3 text-cyan-400" />
                      <span className="text-neutral-400">Vol:</span>
                      <span className="text-ink font-bold">{formatVolume(volActivityStats.vol)}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${volActivityStats.activityBadge}`}>
                        {volActivityStats.activityLabel}
                      </span>
                      <span className="text-neutral-500 hidden xl:inline">
                        ({volActivityStats.pctDiff >= 0 ? '+' : ''}{(volActivityStats.pctDiff ?? 0).toFixed(1)}% vs 20MA)
                      </span>
                      {volActivityStats.turnover && (
                        <span className="text-neutral-500 hidden 2xl:inline">
                          (${formatVolume(volActivityStats.turnover)})
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full text-neutral-400 text-xs">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-400" />
              Interactive D3 Canvas: Drag to pan, scroll to zoom, hover for price inspection
            </span>
            <span className="text-neutral-500 font-mono">D3.js v7 Core Engine</span>
          </div>
        )}
      </div>

      {/* 3. D3 Main Interactive Canvas Stage */}
      <div
        ref={containerRef}
        className="w-full relative select-none cursor-crosshair overflow-hidden rounded-xl bg-neutral-950/90 border border-neutral-800/80 shadow-inner"
      >
        <svg
          ref={svgRef}
          width={containerWidth}
          height={totalHeight}
          className="block w-full h-auto"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <defs>
            {/* Area Gradient for Bullish / Neutral */}
            <linearGradient id="d3AreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={performanceStats?.isPositive ? '#10b981' : '#D4A853'}
                stopOpacity="0.32"
              />
              <stop
                offset="50%"
                stopColor={performanceStats?.isPositive ? '#10b981' : '#D4A853'}
                stopOpacity="0.10"
              />
              <stop
                offset="100%"
                stopColor={performanceStats?.isPositive ? '#10b981' : '#D4A853'}
                stopOpacity="0.0"
              />
            </linearGradient>

            {/* AI Prediction Cone 95% Interval */}
            <linearGradient id="d3Cone95" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.04" />
            </linearGradient>

            {/* AI Prediction Cone 80% Interval */}
            <linearGradient id="d3Cone80" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.10" />
            </linearGradient>

            {/* Bollinger Band Cloud */}
            <linearGradient id="d3BollingerGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D4A853" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#D4A853" stopOpacity="0.03" />
            </linearGradient>

            {/* Clip path for zoomed content area */}
            <clipPath id="chart-area-clip">
              <rect
                x={margins.left}
                y={margins.top}
                width={Math.max(0, containerWidth - margins.left - margins.right)}
                height={mainChartHeight - margins.top - margins.bottom}
              />
            </clipPath>
          </defs>

          {/* Horizontal Gridlines & Price Ticks */}
          <g className="y-gridlines" opacity="0.6">
            {yTicks.map(({ y, label, price }) => (
              <g key={`y-tick-${price}`}>
                <line
                  x1={margins.left}
                  y1={y}
                  x2={containerWidth - margins.right}
                  y2={y}
                  stroke="var(--border-color)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={containerWidth - margins.right + 8}
                  y={y + 3.5}
                  fill="var(--text-muted)"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {label}
                </text>
              </g>
            ))}
          </g>

          {/* Vertical Gridlines & Date Ticks */}
          <g className="x-gridlines" opacity="0.6">
            {xTicks.map(({ x, label }, idx) => {
              if (x < margins.left || x > containerWidth - margins.right) return null;
              return (
                <g key={`x-tick-${idx}`}>
                  <line
                    x1={x}
                    y1={margins.top}
                    x2={x}
                    y2={mainChartHeight - margins.bottom}
                    stroke="var(--border-color)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={mainChartHeight - margins.bottom + 18}
                    fill="var(--text-muted)"
                    fontSize="10"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Volume Overlay Axis Ticks & Boundary Line */}
          {indicators.volume && (
            <g className="volume-axis-layer">
              {/* Volume Overlay Top Boundary Line */}
              <line
                x1={margins.left}
                y1={volumeTopY}
                x2={containerWidth - margins.right}
                y2={volumeTopY}
                stroke="var(--border-color)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={margins.left + 4}
                y={volumeTopY - 4}
                fill="var(--text-muted)"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="600"
              >
                VOL OVERLAY {showVolMA ? '(20-MA)' : ''}
              </text>

              {/* Volume Ticks & Labels on Right Margin */}
              {volumeTicks.map((vt) => (
                <g key={`vol-tick-${vt.val}`}>
                  <line
                    x1={margins.left}
                    y1={vt.y}
                    x2={containerWidth - margins.right}
                    y2={vt.y}
                    stroke="var(--border-color)"
                    strokeDasharray="2 3"
                    strokeWidth="0.75"
                    opacity="0.6"
                  />
                  <text
                    x={containerWidth - margins.right + 8}
                    y={vt.y + 3}
                    fill="var(--accent-primary)"
                    fontSize="9"
                    fontFamily="monospace"
                    opacity="0.85"
                  >
                    {vt.label}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* CLIPPED PLOT AREA: Candlesticks, Area, Lines, Forecasts */}
          <g clipPath="url(#chart-area-clip)">
            {/* 1. Volume Overlay Sub-Bars & 20-MA Trendline */}
            {indicators.volume && (
              <g className="volume-overlay-bars">
                {/* Volume Overlay Soft Background Tint */}
                <rect
                  x={margins.left}
                  y={volumeTopY}
                  width={Math.max(0, containerWidth - margins.left - margins.right)}
                  height={volumeOverlayHeight}
                  fill="var(--bg-inset)"
                  fillOpacity="0.45"
                />

                {/* Individual Period Volume Activity Bars */}
                {historicalOnly.map((p, i) => {
                  if (!p.volume) return null;
                  const x = currentXScale(p.parsedDate);
                  if (x < margins.left - 25 || x > containerWidth - margins.right + 25) return null;
                  const volH = Math.max(2, volumeBaseY - volScale(p.volume));
                  const y = volumeBaseY - volH;
                  const isUp = p.close >= (p.open ?? p.close);
                  const isHovered = hoveredPoint && hoveredPoint.timestamp === p.timestamp;
                  const barWidth = Math.max(1.5, candleBarWidth);
                  const fillColor = isUp
                    ? isHovered ? 'rgba(16, 185, 129, 0.95)' : 'rgba(16, 185, 129, 0.45)'
                    : isHovered ? 'rgba(244, 63, 94, 0.95)' : 'rgba(244, 63, 94, 0.45)';
                  const strokeColor = isUp ? '#10b981' : '#f43f5e';

                  return (
                    <g key={`vol-${i}`} className="vol-bar-group">
                      <rect
                        x={x - barWidth / 2}
                        y={y}
                        width={barWidth}
                        height={volH}
                        fill={fillColor}
                        stroke={strokeColor}
                        strokeWidth={isHovered ? 1.5 : 0.75}
                        rx={1}
                      />
                      {isHovered && (
                        <line
                          x1={x}
                          y1={volumeTopY}
                          x2={x}
                          y2={volumeBaseY}
                          stroke={strokeColor}
                          strokeWidth="1.5"
                          opacity="0.8"
                        />
                      )}
                    </g>
                  );
                })}

                {/* 20-Period Volume Moving Average Line */}
                {showVolMA && volMAPath && (
                  <path
                    d={volMAPath}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                    opacity="0.85"
                  />
                )}
              </g>
            )}

            {/* 2. Bollinger Bands Ribbon */}
            {indicators.bollinger && bbAreaPath && (
              <path d={bbAreaPath} fill="url(#d3BollingerGradient)" stroke="#D4A853" strokeWidth="0.8" strokeDasharray="3 2" opacity="0.7" />
            )}

            {/* 3. Area Chart Mode */}
            {chartType === 'area' && areaPath && (
              <g className="d3-area-layer">
                <path d={areaPath} fill="url(#d3AreaGradient)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke={performanceStats?.isPositive ? '#10b981' : '#D4A853'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* 4. Line Chart Mode */}
            {chartType === 'line' && linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#D4A853"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {/* 5. Candlestick Chart Mode (D3 OHLC Bars) */}
            {chartType === 'candlestick' && (
              <g className="d3-candlestick-layer">
                {historicalOnly.map((p, i) => {
                  const x = currentXScale(p.parsedDate);
                  // Viewport culling for 60fps performance
                  if (x < margins.left - 30 || x > containerWidth - margins.right + 30) return null;

                  const highY = yScale(p.high);
                  const lowY = yScale(p.low);
                  const openY = yScale(p.open ?? p.close);
                  const closeY = yScale(p.close);
                  const isUp = p.close >= (p.open ?? p.close);
                  const color = isUp ? '#10b981' : '#f43f5e';
                  const bodyTop = Math.min(openY, closeY);
                  const bodyHeight = Math.max(1.5, Math.abs(closeY - openY));

                  return (
                    <g key={`d3-candle-${i}`} className="candle-group">
                      {/* High-Low Wick */}
                      <line
                        x1={x}
                        y1={highY}
                        x2={x}
                        y2={lowY}
                        stroke={color}
                        strokeWidth={Math.max(1, candleBarWidth > 6 ? 1.5 : 1)}
                      />
                      {/* Real Body */}
                      <rect
                        x={x - candleBarWidth / 2}
                        y={bodyTop}
                        width={candleBarWidth}
                        height={bodyHeight}
                        fill={color}
                        stroke={color}
                        strokeWidth="0.5"
                        rx="1"
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {/* 6. Technical Moving Averages */}
            {indicators.sma20 && sma20Path && (
              <path
                d={sma20Path}
                fill="none"
                stroke="#D4A853"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            )}
            {indicators.sma50 && sma50Path && (
              <path
                d={sma50Path}
                fill="none"
                stroke="#E07A5F"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            )}

            {/* 7. AI Prediction Confidence Cones */}
            {cone95Path && <path d={cone95Path} fill="url(#d3Cone95)" />}
            {cone80Path && <path d={cone80Path} fill="url(#d3Cone80)" />}

            {/* 8. AI Forecast Line */}
            {forecastLinePath && (
              <path
                d={forecastLinePath}
                fill="none"
                stroke="#14B8A6"
                strokeWidth="2.5"
                strokeDasharray="5 3"
                strokeLinecap="round"
              />
            )}

            {/* Dividing Line at Forecast Origin */}
            {forecastStartIndex > 0 && combinedPoints.length > historicalOnly.length && (
              <g className="projection-origin">
                <line
                  x1={currentXScale(combinedPoints[forecastStartIndex].parsedDate)}
                  y1={margins.top}
                  x2={currentXScale(combinedPoints[forecastStartIndex].parsedDate)}
                  y2={mainChartHeight - margins.bottom}
                  stroke="#14B8A6"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                  opacity="0.8"
                />
                <text
                  x={currentXScale(combinedPoints[forecastStartIndex].parsedDate) + 6}
                  y={margins.top + 14}
                  fill="#14B8A6"
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  AI PROJECTION ORIGIN →
                </text>
              </g>
            )}
          </g>

          {/* D3 RSI OSCILLATOR SUB-PANEL */}
          {indicators.rsi && (
            <g className="rsi-subpanel" transform={`translate(0, ${mainChartHeight + rsiGap})`}>
              {/* Background */}
              <rect
                x={margins.left}
                y={margins.top}
                width={containerWidth - margins.left - margins.right}
                height={rsiPanelHeight}
                fill="var(--bg-inset)"
                rx="4"
                stroke="var(--border-color)"
                strokeWidth="1"
              />

              {/* 70 Overbought Threshold */}
              <line
                x1={margins.left}
                y1={margins.top + rsiPanelHeight * 0.3}
                x2={containerWidth - margins.right}
                y2={margins.top + rsiPanelHeight * 0.3}
                stroke="#f43f5e"
                strokeDasharray="3 3"
                strokeWidth="1"
                opacity="0.7"
              />
              <text
                x={containerWidth - margins.right + 8}
                y={margins.top + rsiPanelHeight * 0.3 + 3.5}
                fill="#f43f5e"
                fontSize="9"
                fontFamily="monospace"
              >
                70
              </text>

              {/* 30 Oversold Threshold */}
              <line
                x1={margins.left}
                y1={margins.top + rsiPanelHeight * 0.7}
                x2={containerWidth - margins.right}
                y2={margins.top + rsiPanelHeight * 0.7}
                stroke="#10b981"
                strokeDasharray="3 3"
                strokeWidth="1"
                opacity="0.7"
              />
              <text
                x={containerWidth - margins.right + 8}
                y={margins.top + rsiPanelHeight * 0.7 + 3.5}
                fill="#10b981"
                fontSize="9"
                fontFamily="monospace"
              >
                30
              </text>

              {/* RSI Curve */}
              {rsiPath && (
                <path
                  d={rsiPath}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              )}
              <text
                x={margins.left + 8}
                y={margins.top + 14}
                fill="#a3a3a3"
                fontSize="10"
                fontFamily="sans-serif"
                fontWeight="bold"
              >
                RSI (14-Period Momentum)
              </text>
            </g>
          )}

          {/* D3 INTERACTIVE CROSSHAIR & HOVER POINTER */}
          {hoverCoords && hoveredPoint && (
            <g className="d3-crosshair-layer" pointerEvents="none">
              {/* Vertical Guide Line */}
              <line
                x1={hoverCoords.x}
                y1={margins.top}
                x2={hoverCoords.x}
                y2={totalHeight - margins.bottom}
                stroke="#94a3b8"
                strokeDasharray="3 3"
                strokeWidth="1"
                opacity="0.75"
              />

              {/* Horizontal Guide Line across Price Axis */}
              {hoverCoords.y <= mainChartHeight - margins.bottom && (
                <line
                  x1={margins.left}
                  y1={hoverCoords.y}
                  x2={containerWidth - margins.right}
                  y2={hoverCoords.y}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                  opacity="0.75"
                />
              )}

              {/* Snapping Indicator Circle */}
              <circle
                cx={hoverCoords.x}
                cy={hoverCoords.y}
                r="4.5"
                fill="var(--bg-card)"
                stroke={hoveredPoint.isForecast ? '#14B8A6' : '#D4A853'}
                strokeWidth="2.5"
              />

              {/* Snapped Price Badge on Y-Axis */}
              <g transform={`translate(${containerWidth - margins.right + 2}, ${hoverCoords.y - 10})`}>
                <rect width="58" height="20" fill="var(--accent-primary)" rx="4" />
                <text x="29" y="14" fill="var(--accent-contrast)" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                  ${((hoveredPoint.estimatedPrice || hoveredPoint.close) ?? 0).toFixed(2)}
                </text>
              </g>

              {/* Snapped Volume Badge on Volume Y-Axis */}
              {indicators.volume && hoveredPoint.volume !== undefined && !hoveredPoint.isForecast && (
                <g transform={`translate(${containerWidth - margins.right + 2}, ${volScale(hoveredPoint.volume) - 9})`}>
                  <rect width="60" height="18" fill="var(--accent-ai)" rx="4" />
                  <text x="30" y="13" fill="#ffffff" fontSize="9" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                    {formatVolume(hoveredPoint.volume)}
                  </text>
                </g>
              )}

              {/* Snapped Date Badge on X-Axis */}
              <g transform={`translate(${hoverCoords.x - 42}, ${mainChartHeight - margins.bottom + 4})`}>
                <rect width="84" height="18" fill="var(--bg-card)" stroke="var(--border-strong)" rx="4" />
                <text x="42" y="13" fill="var(--text-primary)" fontSize="10" fontFamily="monospace" textAnchor="middle">
                  {hoveredPoint.timestamp}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* 4. Bottom Information Strip: Backend API Connection Info & Performance Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-t border-neutral-800/80 pt-3">
        {/* Left: Backend API Data Status */}
        <div className="flex items-center gap-2 text-neutral-400 font-mono text-[11px]">
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Backend API:
          </span>
          <span className="text-neutral-300">/api/stocks/{symbol}/history</span>
          {backendFetchTime && (
            <span className="text-neutral-500">({backendFetchTime})</span>
          )}
          <span className="text-neutral-500">•</span>
          <span className="text-neutral-400">{filteredHistory.length} historical bars rendered</span>
        </div>

        {/* Right: Period Return & High / Low Metrics */}
        {performanceStats && (
          <div className="flex items-center gap-4 text-xs font-mono">
            <div>
              <span className="text-neutral-500 text-[11px] mr-1">Period Return:</span>
              <span
                className={`font-bold ${
                  performanceStats.isPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {performanceStats.isPositive ? '+' : ''}
                {(performanceStats.changePercent ?? 0).toFixed(2)}% (${(performanceStats.change ?? 0).toFixed(2)})
              </span>
            </div>
            <div className="hidden sm:block">
              <span className="text-neutral-500 text-[11px] mr-1">Range:</span>
              <span className="text-neutral-300">
                ${(performanceStats.periodLow ?? 0).toFixed(2)} - ${(performanceStats.periodHigh ?? 0).toFixed(2)}
              </span>
            </div>
            {performanceStats.avgVolume > 0 && (
              <div className="hidden md:block">
                <span className="text-neutral-500 text-[11px] mr-1">Avg Vol:</span>
                <span className="text-neutral-300 font-semibold">{formatVolume(performanceStats.avgVolume)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. AI Chart Diagnostic Drawer */}
      <AnimatePresence>
        {chartExplanation && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-500/30 text-neutral-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-blue-300">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  <span>NEXORA AI D3 Technical Diagnostic</span>
                </div>
                <button
                  onClick={() => setChartExplanation(null)}
                  className="text-neutral-400 hover:text-ink text-xs px-2 py-0.5 rounded bg-neutral-800"
                >
                  Dismiss
                </button>
              </div>
              <p className="leading-relaxed whitespace-pre-line text-neutral-300 font-sans">
                {chartExplanation}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

D3InteractiveStockChart.displayName = 'D3InteractiveStockChart';
