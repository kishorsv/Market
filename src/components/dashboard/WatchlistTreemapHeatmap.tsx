import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary } from '../../types/stock';
import {
  TrendingUp,
  TrendingDown,
  Layers,
  Sparkles,
  Maximize2,
  Minimize2,
  Bell,
  CheckCircle,
  Plus,
  Zap,
  ExternalLink,
  Filter,
  BarChart2,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Clock,
  Calendar,
  Search,
  X,
  Droplets,
  Activity,
} from 'lucide-react';

export type MetricMode = 'daily' | 'ytd';
type SizingMode = 'marketCap' | 'equal' | 'volume' | 'performance';
type GroupingMode = 'sector' | 'flat';
export type LiquidityOverlayMode = 'both' | 'borders' | 'overlay' | 'off';
export type LiquidityTier = 'ultra' | 'high' | 'moderate' | 'low';

interface LeafData {
  symbol: string;
  name: string;
  price: number;
  changePercent: number; // 1D daily %
  change: number; // 1D daily $
  ytdChangePercent: number; // Year-to-Date %
  displayPercent: number; // Active percentage (daily or YTD)
  marketCap: number;
  volume: number;
  avgVolume?: number;
  volRatioToAvg?: number;
  volumeScore?: number;
  liquidityTier?: LiquidityTier;
  liquidityLabel?: string;
  borderWidthPx?: number;
  volumeRank?: number;
  volumePercentile?: number;
  sector: string;
  aiSignal?: {
    direction: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    score: number;
  };
  value: number;
  tickDirection?: 'up' | 'down' | 'neutral';
  alertsCount: number;
  isCurrentStock: boolean;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
}

interface TreeNodeData {
  name: string;
  isSector?: boolean;
  sectorName?: string;
  children?: TreeNodeData[];
  // Leaf properties
  symbol?: string;
  stockName?: string;
  price?: number;
  changePercent?: number;
  change?: number;
  ytdChangePercent?: number;
  displayPercent?: number;
  marketCap?: number;
  volume?: number;
  avgVolume?: number;
  volRatioToAvg?: number;
  volumeScore?: number;
  liquidityTier?: LiquidityTier;
  liquidityLabel?: string;
  borderWidthPx?: number;
  volumeRank?: number;
  volumePercentile?: number;
  sector?: string;
  aiSignal?: {
    direction: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    score: number;
  };
  value?: number;
  tickDirection?: 'up' | 'down' | 'neutral';
  alertsCount?: number;
  isCurrentStock?: boolean;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
}

export const WatchlistTreemapHeatmap: React.FC = () => {
  const {
    watchlist,
    selectedSymbol,
    setSelectedSymbol,
    livePrices,
    alerts,
    openAlertModal,
    addToWatchlist,
    setIsSearchOpen,
    isLiveTickerActive,
    refreshStockData,
    addNotification,
  } = useApp();

  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 800,
    height: 380,
  });

  const [metricMode, setMetricMode] = useState<MetricMode>('daily');
  const [sizingMode, setSizingMode] = useState<SizingMode>('marketCap');
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('sector');
  const [liquidityMode, setLiquidityMode] = useState<LiquidityOverlayMode>('both');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<string>('ALL');
  const [allStocks, setAllStocks] = useState<StockSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [timeAgo, setTimeAgo] = useState<string>('Just now');
  const [hoveredNode, setHoveredNode] = useState<{
    leaf: LeafData;
    x: number;
    y: number;
  } | null>(null);

  // Load / manually refresh stock catalog data to update heatmap metrics without reloading the dashboard
  const fetchTreemapData = useCallback(async (isManual: boolean = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      // 1. Fetch fresh stock catalog with latest prices, market caps, and AI signals
      const catalog = await api.searchStocks('');
      setAllStocks(catalog);

      // 2. Also trigger active stock refresh in context if manual refresh
      if (isManual && refreshStockData) {
        await refreshStockData(selectedSymbol);
      }

      // 3. Update timestamp
      const now = new Date();
      setLastRefreshed(now);

      if (isManual && addNotification) {
        addNotification(
          'success',
          'Heatmap Refreshed',
          `Treemap data updated at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
        );
      }
    } catch (err) {
      console.error('Failed to load/refresh catalog for treemap:', err);
      if (isManual && addNotification) {
        addNotification('error', 'Refresh Failed', 'Unable to retrieve latest heatmap data.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [refreshStockData, selectedSymbol, addNotification]);

  // Initial data load on mount
  useEffect(() => {
    fetchTreemapData(false);
  }, [fetchTreemapData]);

  // Dynamic relative timestamp ticker (e.g. "Just now", "15s ago", "2m ago")
  useEffect(() => {
    const updateRelativeTime = () => {
      const diffSeconds = Math.floor((Date.now() - lastRefreshed.getTime()) / 1000);
      if (diffSeconds < 5) {
        setTimeAgo('Just now');
      } else if (diffSeconds < 60) {
        setTimeAgo(`${diffSeconds}s ago`);
      } else if (diffSeconds < 3600) {
        const mins = Math.floor(diffSeconds / 60);
        setTimeAgo(`${mins}m ago`);
      } else {
        setTimeAgo(lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    };

    updateRelativeTime();
    const timer = setInterval(updateRelativeTime, 2000);
    return () => clearInterval(timer);
  }, [lastRefreshed]);

  // Monitor container dimensions with ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const entry = entries[0];
      const width = entry.contentRect.width;
      const height = isExpanded ? 540 : 380;
      if (width > 0) {
        setDimensions({ width, height });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [isExpanded]);

  // Combine watchlist with real-time live prices, YTD trend & stock metadata
  const enrichedWatchlist: LeafData[] = useMemo(() => {
    // 1. Gather volumes across all watchlist securities to calibrate relative liquidity scales
    const allVols = watchlist.map((item) => {
      const s = allStocks.find((stock) => stock.symbol === item.symbol);
      return s?.volume ?? 10_000_000;
    });
    const minWatchlistVol = Math.min(...(allVols.length ? allVols : [1_000_000]));
    const maxWatchlistVol = Math.max(...(allVols.length ? allVols : [100_000_000]));
    const volSpan = Math.max(1, maxWatchlistVol - minWatchlistVol);
    const sortedVolsDesc = [...allVols].sort((a, b) => b - a);

    return watchlist.map((item) => {
      const stock = allStocks.find((s) => s.symbol === item.symbol);
      const live = livePrices[item.symbol];

      const price = live?.price ?? stock?.price ?? 100;
      const changePercent = live?.changePercent ?? stock?.changePercent ?? 0;
      const change = live?.change ?? stock?.change ?? 0;
      const marketCap = stock?.marketCap ?? 50_000_000_000;
      const volume = stock?.volume ?? 10_000_000;
      const avgVolume = stock?.avgVolume ?? volume;
      const volRatioToAvg = avgVolume > 0 ? Number((volume / avgVolume).toFixed(2)) : 1.0;
      const volumeScore = Number(Math.max(0, Math.min(1, (volume - minWatchlistVol) / volSpan)).toFixed(3));

      // Percentile ranking within current watchlist
      const rankIndex = sortedVolsDesc.findIndex((v) => v <= volume);
      const volumeRank = rankIndex >= 0 ? rankIndex + 1 : sortedVolsDesc.length;
      const volumePercentile = Math.max(1, Math.round((volumeRank / sortedVolsDesc.length) * 100));

      // Determine Liquidity Tier and border thickness:
      // - Tier 4 'ultra' (Mega Liquidity): Top echelon (score >= 0.65 or volume >= 45M or volRatioToAvg >= 1.4) -> 5px border
      // - Tier 3 'high' (High Liquidity): (score >= 0.35 or volume >= 22M or volRatioToAvg >= 1.1) -> 3.5px border
      // - Tier 2 'moderate' (Moderate Liquidity): (score >= 0.12 or volume >= 8M) -> 2px border
      // - Tier 1 'low' (Light Liquidity): Below -> 1px border
      let liquidityTier: LiquidityTier = 'low';
      let liquidityLabel = 'Light Liquidity';
      let borderWidthPx = 1;

      if (volumeScore >= 0.65 || volume >= 45_000_000 || volRatioToAvg >= 1.4) {
        liquidityTier = 'ultra';
        liquidityLabel = 'Mega Liquidity';
        borderWidthPx = 5;
      } else if (volumeScore >= 0.35 || volume >= 22_000_000 || volRatioToAvg >= 1.1) {
        liquidityTier = 'high';
        liquidityLabel = 'High Liquidity';
        borderWidthPx = 3.5;
      } else if (volumeScore >= 0.12 || volume >= 8_000_000) {
        liquidityTier = 'moderate';
        liquidityLabel = 'Moderate Liquidity';
        borderWidthPx = 2;
      } else {
        liquidityTier = 'low';
        liquidityLabel = 'Light Liquidity';
        borderWidthPx = 1;
      }

      const sector = stock?.sector || 'Diversified / Technology';
      const aiSignal = stock?.aiSignal;
      const tickDirection = live?.tickDirection ?? 'neutral';
      const alertsCount = alerts.filter(
        (a) => a.symbol === item.symbol && a.status === 'ACTIVE'
      ).length;
      const isCurrentStock = selectedSymbol === item.symbol;

      // Base YTD return computation with live price reactivity
      let baseYtd = stock?.ytdChangePercent;
      if (baseYtd === undefined) {
        if (stock?.fiftyTwoWeekLow && stock?.fiftyTwoWeekHigh) {
          const ratio = (stock.price - stock.fiftyTwoWeekLow) / (stock.fiftyTwoWeekHigh - stock.fiftyTwoWeekLow);
          baseYtd = Number(((ratio * 0.5 - 0.1) * 100).toFixed(2));
        } else {
          baseYtd = 14.5;
        }
      }

      // Start-of-year base price: P_start = basePrice / (1 + baseYtd/100)
      const baseStockPrice = stock?.price ?? price;
      const startOfYearPrice = baseStockPrice / (1 + (baseYtd / 100));
      const liveYtdChangePercent = Number((((price - startOfYearPrice) / startOfYearPrice) * 100).toFixed(2));

      const displayPercent = metricMode === 'ytd' ? liveYtdChangePercent : changePercent;

      let value = 1;
      const momentumWeight = 1 + Math.abs(displayPercent) / (metricMode === 'daily' ? 12 : 30);
      if (sizingMode === 'marketCap') {
        // Market cap weighted with active horizon momentum so leaders expand visibly when switching
        value = Math.max(1, (marketCap / 1e9) * (1 + Math.abs(displayPercent) / (metricMode === 'daily' ? 20 : 60)));
      } else if (sizingMode === 'volume') {
        value = Math.max(1, (volume / 1e6) * (1 + Math.abs(displayPercent) / (metricMode === 'daily' ? 20 : 60)));
      } else if (sizingMode === 'performance') {
        // Direct magnitude scaling of active metric
        value = Math.max(0.5, Math.abs(displayPercent));
      } else {
        // Equal area modulated by active horizon performance
        value = Math.max(0.5, momentumWeight);
      }

      return {
        symbol: item.symbol,
        name: stock?.name || item.name,
        price,
        changePercent,
        change,
        ytdChangePercent: liveYtdChangePercent,
        displayPercent,
        marketCap,
        volume,
        avgVolume,
        volRatioToAvg,
        volumeScore,
        liquidityTier,
        liquidityLabel,
        borderWidthPx,
        volumeRank,
        volumePercentile,
        sector,
        aiSignal,
        value,
        tickDirection,
        alertsCount,
        isCurrentStock,
        fiftyTwoWeekHigh: stock?.fiftyTwoWeekHigh,
        fiftyTwoWeekLow: stock?.fiftyTwoWeekLow,
      };
    });
  }, [watchlist, allStocks, livePrices, sizingMode, selectedSymbol, alerts, metricMode]);

  // Extract unique sectors from watchlist
  const uniqueSectors = useMemo(() => {
    const sectors = new Set<string>();
    enrichedWatchlist.forEach((item) => {
      if (item.sector) sectors.add(item.sector);
    });
    return Array.from(sectors).sort();
  }, [enrichedWatchlist]);

  // Filtered watchlist based on search input (ticker symbol, sector name, or company name) and selected sector pill
  const filteredWatchlist: LeafData[] = useMemo(() => {
    let list = enrichedWatchlist;

    // Filter by sector pill if not 'ALL'
    if (selectedSectorFilter !== 'ALL') {
      list = list.filter(
        (item) => item.sector.toLowerCase() === selectedSectorFilter.toLowerCase()
      );
    }

    // Filter by search bar query: matches ticker symbol, sector name, or company name
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;

    return list.filter((item) => {
      const symMatch = item.symbol.toLowerCase().includes(q);
      const secMatch = item.sector.toLowerCase().includes(q);
      const nameMatch = item.name.toLowerCase().includes(q);
      return symMatch || secMatch || nameMatch;
    });
  }, [enrichedWatchlist, searchQuery, selectedSectorFilter]);

  // Summary stats for the active watchlist based on selected horizon mode and filtered stocks
  const stats = useMemo(() => {
    if (filteredWatchlist.length === 0) {
      return {
        avgReturn: 0,
        gainers: 0,
        losers: 0,
        flat: 0,
        topPerformer: null,
        worstPerformer: null,
        totalVolume: 0,
        highestVolumeStock: null as LeafData | null,
        highLiquidityCount: 0,
      };
    }
    let totalReturn = 0;
    let totalVolume = 0;
    let gainers = 0;
    let losers = 0;
    let flat = 0;
    let top = filteredWatchlist[0];
    let worst = filteredWatchlist[0];
    let highestVolStock = filteredWatchlist[0];
    let highLiquidityCount = 0;

    const flatThreshold = metricMode === 'daily' ? 0.05 : 0.5;

    filteredWatchlist.forEach((item) => {
      const val = item.displayPercent;
      totalReturn += val;
      totalVolume += item.volume;
      if (item.liquidityTier === 'ultra' || item.liquidityTier === 'high') {
        highLiquidityCount++;
      }
      if (val > flatThreshold) gainers++;
      else if (val < -flatThreshold) losers++;
      else flat++;

      if (val > top.displayPercent) top = item;
      if (val < worst.displayPercent) worst = item;
      if (item.volume > (highestVolStock?.volume || 0)) highestVolStock = item;
    });

    const avgReturn = totalReturn / filteredWatchlist.length;
    return {
      avgReturn,
      gainers,
      losers,
      flat,
      topPerformer: top,
      worstPerformer: worst,
      totalVolume,
      highestVolumeStock: highestVolStock,
      highLiquidityCount,
    };
  }, [filteredWatchlist, metricMode]);

  // D3 Squarified Treemap Layout Calculation
  const treemapLayout = useMemo(() => {
    if (filteredWatchlist.length === 0 || dimensions.width <= 0) return null;

    let rootData: TreeNodeData;

    if (groupingMode === 'sector') {
      // Group by sector
      const sectorMap = new Map<string, LeafData[]>();
      filteredWatchlist.forEach((item) => {
        const current = sectorMap.get(item.sector) || [];
        current.push(item);
        sectorMap.set(item.sector, current);
      });

      const sectorChildren: TreeNodeData[] = Array.from(sectorMap.entries()).map(
        ([sector, items]) => ({
          name: sector,
          isSector: true,
          sectorName: sector,
          children: items.map((item) => ({
            name: item.symbol,
            symbol: item.symbol,
            stockName: item.name,
            price: item.price,
            changePercent: item.changePercent,
            change: item.change,
            ytdChangePercent: item.ytdChangePercent,
            displayPercent: item.displayPercent,
            marketCap: item.marketCap,
            volume: item.volume,
            avgVolume: item.avgVolume,
            volRatioToAvg: item.volRatioToAvg,
            volumeScore: item.volumeScore,
            liquidityTier: item.liquidityTier,
            liquidityLabel: item.liquidityLabel,
            borderWidthPx: item.borderWidthPx,
            volumeRank: item.volumeRank,
            volumePercentile: item.volumePercentile,
            sector: item.sector,
            aiSignal: item.aiSignal,
            value: item.value,
            tickDirection: item.tickDirection,
            alertsCount: item.alertsCount,
            isCurrentStock: item.isCurrentStock,
            fiftyTwoWeekHigh: item.fiftyTwoWeekHigh,
            fiftyTwoWeekLow: item.fiftyTwoWeekLow,
          })),
        })
      );

      rootData = {
        name: 'Watchlist Root',
        children: sectorChildren,
      };
    } else {
      // Flat hierarchy
      rootData = {
        name: 'Watchlist Root',
        children: filteredWatchlist.map((item) => ({
          name: item.symbol,
          symbol: item.symbol,
          stockName: item.name,
          price: item.price,
          changePercent: item.changePercent,
          change: item.change,
          ytdChangePercent: item.ytdChangePercent,
          displayPercent: item.displayPercent,
          marketCap: item.marketCap,
          volume: item.volume,
          avgVolume: item.avgVolume,
          volRatioToAvg: item.volRatioToAvg,
          volumeScore: item.volumeScore,
          liquidityTier: item.liquidityTier,
          liquidityLabel: item.liquidityLabel,
          borderWidthPx: item.borderWidthPx,
          volumeRank: item.volumeRank,
          volumePercentile: item.volumePercentile,
          sector: item.sector,
          aiSignal: item.aiSignal,
          value: item.value,
          tickDirection: item.tickDirection,
          alertsCount: item.alertsCount,
          isCurrentStock: item.isCurrentStock,
          fiftyTwoWeekHigh: item.fiftyTwoWeekHigh,
          fiftyTwoWeekLow: item.fiftyTwoWeekLow,
        })),
      };
    }

    const hierarchyRoot = d3
      .hierarchy<TreeNodeData>(rootData)
      .sum((d) => (d.value ? d.value : 0))
      .sort((a, b) => {
        const aPct = a.data.displayPercent || 0;
        const bPct = b.data.displayPercent || 0;
        if (sizingMode === 'performance') {
          return Math.abs(bPct) - Math.abs(aPct);
        }
        if (sizingMode === 'equal') {
          return bPct - aPct;
        }
        const valDiff = (b.value || 0) - (a.value || 0);
        if (Math.abs(valDiff) > 0.05) return valDiff;
        return bPct - aPct;
      });

    const treemap = d3
      .treemap<TreeNodeData>()
      .size([dimensions.width, dimensions.height])
      .paddingOuter(groupingMode === 'sector' ? 6 : 2)
      .paddingTop(groupingMode === 'sector' ? 22 : 2)
      .paddingInner(3)
      .round(true)
      .tile(d3.treemapSquarify.ratio(1.33));

    treemap(hierarchyRoot);

    return hierarchyRoot;
  }, [filteredWatchlist, dimensions, groupingMode, sizingMode]);

  // Color-coded styling based on performance percentage and active horizon mode
  const getColorStyle = (percent: number, mode: MetricMode = metricMode) => {
    if (mode === 'daily') {
      // Standard institutional daily performance ramp (-4% to +4%)
      if (percent >= 4.0) {
        return {
          bg: 'bg-emerald-600',
          text: 'text-white',
          subtext: 'text-emerald-100',
          border: 'border-emerald-400',
          hex: '#059669',
        };
      }
      if (percent >= 2.0) {
        return {
          bg: 'bg-emerald-700',
          text: 'text-white',
          subtext: 'text-emerald-200',
          border: 'border-emerald-500',
          hex: '#047857',
        };
      }
      if (percent >= 0.75) {
        return {
          bg: 'bg-emerald-800',
          text: 'text-emerald-100',
          subtext: 'text-emerald-200/80',
          border: 'border-emerald-600',
          hex: '#065f46',
        };
      }
      if (percent > 0.05) {
        return {
          bg: 'bg-emerald-950/90',
          text: 'text-emerald-300',
          subtext: 'text-emerald-400/80',
          border: 'border-emerald-800',
          hex: '#064e3b',
        };
      }
      if (percent >= -0.05) {
        return {
          bg: 'bg-neutral-850',
          text: 'text-neutral-200',
          subtext: 'text-neutral-400',
          border: 'border-neutral-700',
          hex: '#262626',
        };
      }
      if (percent > -0.75) {
        return {
          bg: 'bg-rose-950/90',
          text: 'text-rose-300',
          subtext: 'text-rose-400/80',
          border: 'border-rose-800',
          hex: '#4c0519',
        };
      }
      if (percent > -2.0) {
        return {
          bg: 'bg-rose-900',
          text: 'text-rose-100',
          subtext: 'text-rose-200/80',
          border: 'border-rose-700',
          hex: '#881337',
        };
      }
      if (percent > -4.0) {
        return {
          bg: 'bg-rose-700',
          text: 'text-white',
          subtext: 'text-rose-200',
          border: 'border-rose-500',
          hex: '#be123c',
        };
      }
      return {
        bg: 'bg-rose-600',
        text: 'text-white',
        subtext: 'text-rose-100',
        border: 'border-rose-400',
        hex: '#e11d48',
      };
    } else {
      // Macro Year-to-Date Trend Scale (-35% to +40%+)
      if (percent >= 40.0) {
        return {
          bg: 'bg-emerald-600',
          text: 'text-white',
          subtext: 'text-emerald-100',
          border: 'border-emerald-400',
          hex: '#059669',
        };
      }
      if (percent >= 20.0) {
        return {
          bg: 'bg-emerald-700',
          text: 'text-white',
          subtext: 'text-emerald-200',
          border: 'border-emerald-500',
          hex: '#047857',
        };
      }
      if (percent >= 10.0) {
        return {
          bg: 'bg-emerald-800',
          text: 'text-emerald-100',
          subtext: 'text-emerald-200/80',
          border: 'border-emerald-600',
          hex: '#065f46',
        };
      }
      if (percent > 1.0) {
        return {
          bg: 'bg-emerald-950/90',
          text: 'text-emerald-300',
          subtext: 'text-emerald-400/80',
          border: 'border-emerald-800',
          hex: '#064e3b',
        };
      }
      if (percent >= -1.0) {
        return {
          bg: 'bg-neutral-850',
          text: 'text-neutral-200',
          subtext: 'text-neutral-400',
          border: 'border-neutral-700',
          hex: '#262626',
        };
      }
      if (percent > -10.0) {
        return {
          bg: 'bg-rose-950/90',
          text: 'text-rose-300',
          subtext: 'text-rose-400/80',
          border: 'border-rose-800',
          hex: '#4c0519',
        };
      }
      if (percent > -20.0) {
        return {
          bg: 'bg-rose-900',
          text: 'text-rose-100',
          subtext: 'text-rose-200/80',
          border: 'border-rose-700',
          hex: '#881337',
        };
      }
      if (percent > -35.0) {
        return {
          bg: 'bg-rose-700',
          text: 'text-white',
          subtext: 'text-rose-200',
          border: 'border-rose-500',
          hex: '#be123c',
        };
      }
      return {
        bg: 'bg-rose-600',
        text: 'text-white',
        subtext: 'text-rose-100',
        border: 'border-rose-400',
        hex: '#e11d48',
      };
    }
  };

  // Quick addition suggestions if watchlist is small
  const popularSuggestions = ['NVDA', 'AAPL', 'MSFT', 'TSLA', 'AMZN', 'GOOGL', 'META'].filter(
    (sym) => !watchlist.some((w) => w.symbol === sym)
  );

  const handleQuickAdd = (sym: string) => {
    const found = allStocks.find((s) => s.symbol === sym);
    addToWatchlist(sym, found?.name || `${sym} Corporation`);
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl shadow-xl overflow-hidden transition-all duration-200">
      {/* Heatmap Header */}
      <div className="p-4 sm:p-5 border-b border-neutral-800/80 bg-neutral-950/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Title & Horizon Indicator */}
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 mt-0.5">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-1.5">
                <span>Watchlist Heatmap</span>
                <span className="text-neutral-500 font-normal">/</span>
                <span className="text-blue-400 font-semibold text-sm">
                  {metricMode === 'daily' ? 'Daily Performance' : 'Year-to-Date Trend'}
                </span>
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[11px] font-mono font-semibold">
                {filteredWatchlist.length !== enrichedWatchlist.length
                  ? `${filteredWatchlist.length} / ${enrichedWatchlist.length} Securities`
                  : `${enrichedWatchlist.length} Securities`}
              </span>
              {isLiveTickerActive && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {metricMode === 'daily'
                ? `Single-day percentage return treemap. Tile sizes reflect ${
                    sizingMode === 'marketCap'
                      ? 'Market Capitalization'
                      : sizingMode === 'volume'
                      ? 'Trading Volume'
                      : 'Equal Area'
                  }.`
                : `Cumulative Year-to-Date (YTD) momentum heatmap. Tile sizes reflect ${
                    sizingMode === 'marketCap'
                      ? 'Market Capitalization'
                      : sizingMode === 'volume'
                      ? 'Trading Volume'
                      : 'Equal Area'
                  } with multi-month leaders highlighted.`}{' '}
              Click any tile to switch active dashboard analysis.
            </p>
          </div>
        </div>

        {/* Header Controls & Toggle Switchers */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Horizon Toggle: Daily Performance vs Year-to-Date Trend */}
          <div className="flex items-center p-1 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-semibold text-neutral-300 shadow-inner">
            <button
              onClick={() => setMetricMode('daily')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                metricMode === 'daily'
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
              title="View 1-day trading performance (% change today)"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Daily Performance</span>
            </button>
            <button
              onClick={() => setMetricMode('ytd')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                metricMode === 'ytd'
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
              title="View Year-to-Date trend and cumulative return"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Year-to-Date Trend</span>
            </button>
          </div>

          {/* Sizing Mode Switcher */}
          <div className="flex items-center p-1 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-semibold text-neutral-300">
            <span className="text-[10px] text-neutral-500 uppercase px-2 font-mono hidden sm:inline">
              Size:
            </span>
            <button
              onClick={() => setSizingMode('marketCap')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                sizingMode === 'marketCap'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Size tiles by Market Capitalization"
            >
              Market Cap
            </button>
            <button
              onClick={() => setSizingMode('equal')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                sizingMode === 'equal'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Size tiles equally"
            >
              Equal Area
            </button>
            <button
              id="treemap-size-volume"
              onClick={() => setSizingMode('volume')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                sizingMode === 'volume'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Size tiles by 24h Volume"
            >
              Volume
            </button>
            <button
              id="treemap-size-performance"
              onClick={() => setSizingMode('performance')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                sizingMode === 'performance'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Size tiles by active Performance magnitude"
            >
              Return %
            </button>
          </div>

          {/* Liquidity Volume Overlay & Border Controls */}
          <div className="flex items-center p-1 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-semibold text-neutral-300">
            <span className="text-[10px] text-neutral-500 uppercase px-2 font-mono hidden md:inline flex items-center gap-1">
              <Droplets className="w-3 h-3 text-sky-400" />
              <span>Liquidity:</span>
            </span>
            <button
              id="treemap-liquidity-both"
              onClick={() => setLiquidityMode('both')}
              className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                liquidityMode === 'both'
                  ? 'bg-sky-950 text-sky-300 border border-sky-500/40 shadow-sm font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Display both Volume Border Thickness and Visual Overlay Badges"
            >
              <Activity className="w-3 h-3 text-sky-400" />
              <span>Borders & Overlay</span>
            </button>
            <button
              id="treemap-liquidity-borders"
              onClick={() => setLiquidityMode('borders')}
              className={`px-2 py-1 rounded-lg transition-colors ${
                liquidityMode === 'borders'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Display Volume-weighted Border Thickness only (1px - 5px)"
            >
              Borders
            </button>
            <button
              id="treemap-liquidity-overlay"
              onClick={() => setLiquidityMode('overlay')}
              className={`px-2 py-1 rounded-lg transition-colors ${
                liquidityMode === 'overlay'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Display Visual Liquidity Overlay badges & volume meters only"
            >
              Overlay
            </button>
            <button
              id="treemap-liquidity-off"
              onClick={() => setLiquidityMode('off')}
              className={`px-2 py-1 rounded-lg transition-colors ${
                liquidityMode === 'off'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Disable volume liquidity visual indicators"
            >
              Off
            </button>
          </div>

          {/* Grouping Mode */}
          <div className="flex items-center p-1 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-semibold text-neutral-300">
            <button
              onClick={() => setGroupingMode('sector')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                groupingMode === 'sector'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Group by Sector"
            >
              Sector
            </button>
            <button
              onClick={() => setGroupingMode('flat')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                groupingMode === 'flat'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'hover:text-white text-neutral-400'
              }`}
              title="Flat matrix"
            >
              Flat
            </button>
          </div>

          {/* Expand Height Toggle */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors"
            title={isExpanded ? 'Collapse Height' : 'Expand Height'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Manual Refresh Button & Timestamp Indicator */}
          <div className="flex items-center gap-1.5 pl-1.5 border-l border-neutral-800">
            <button
              id="treemap-manual-refresh-btn"
              onClick={() => fetchTreemapData(true)}
              disabled={isRefreshing}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 active:scale-95 disabled:opacity-50 text-neutral-300 hover:text-white border border-neutral-800 hover:border-blue-500/40 transition-all flex items-center gap-1.5 text-xs font-semibold shadow-sm group"
              title={`Trigger immediate update of heatmap data without reloading dashboard (Last: ${lastRefreshed.toLocaleTimeString()})`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-blue-400 transition-transform ${
                  isRefreshing ? 'animate-spin text-blue-300' : 'group-hover:rotate-180 duration-500'
                }`}
              />
              <span>{isRefreshing ? 'Updating...' : 'Refresh'}</span>
            </button>

            {/* Timestamp Indicator */}
            <div
              id="treemap-timestamp-indicator"
              className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-400 bg-neutral-900/90 border border-neutral-800 px-2.5 py-1 rounded-xl cursor-default"
              title={`Heatmap data synchronized on ${lastRefreshed.toLocaleDateString()} at ${lastRefreshed.toLocaleTimeString()}`}
            >
              <Clock className="w-3 h-3 text-blue-400" />
              <span className="text-neutral-500 hidden sm:inline">Updated:</span>
              <span className="text-neutral-200 font-semibold">{timeAgo}</span>
              <span className="text-neutral-500 text-[10px] hidden lg:inline">
                ({lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Search Input Bar & Sector Filter Toolbar */}
      <div className="px-4 sm:px-5 py-3 bg-neutral-950/60 border-b border-neutral-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
          <input
            id="treemap-stock-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchQuery('');
            }}
            placeholder="Filter stocks by ticker symbol (e.g. NVDA, AAPL) or sector name..."
            className="w-full pl-9 pr-9 py-2 bg-neutral-900 border border-neutral-800 focus:border-blue-500 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-sans"
          />
          {searchQuery && (
            <button
              id="treemap-clear-search-btn"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sector Quick Filter Pills & Result Counter */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          {/* Active Filter Counter Badge */}
          {(searchQuery.trim() || selectedSectorFilter !== 'ALL') ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/25 text-blue-300 font-mono text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              <span>
                Filtered: {filteredWatchlist.length} of {enrichedWatchlist.length}
              </span>
              <button
                id="treemap-reset-filters-pill"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSectorFilter('ALL');
                }}
                className="ml-1 text-neutral-400 hover:text-white p-0.5 rounded transition-colors"
                title="Reset filter"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <span className="text-[11px] text-neutral-500 font-mono hidden sm:inline">
              {enrichedWatchlist.length} securities in treemap
            </span>
          )}

          {/* Quick Sector Filter Pills */}
          {uniqueSectors.length > 0 && (
            <div className="flex items-center gap-1 overflow-x-auto py-0.5 no-scrollbar max-w-full">
              <span className="text-[10px] text-neutral-500 uppercase font-mono tracking-wider hidden lg:inline mr-1">
                Sectors:
              </span>
              <button
                id="treemap-sector-pill-all"
                onClick={() => setSelectedSectorFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  selectedSectorFilter === 'ALL'
                    ? 'bg-neutral-800 text-white font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850'
                }`}
              >
                All
              </button>
              {uniqueSectors.map((sec) => {
                const isSelected = selectedSectorFilter.toLowerCase() === sec.toLowerCase();
                return (
                  <button
                    id={`treemap-sector-pill-${sec.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                    key={sec}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedSectorFilter('ALL');
                      } else {
                        setSelectedSectorFilter(sec);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-blue-600 text-white font-semibold shadow-sm'
                        : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850'
                    }`}
                  >
                    {sec}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="px-5 py-2.5 bg-neutral-950/40 border-b border-neutral-800/60 flex items-center justify-between gap-4 flex-wrap text-xs">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Watchlist Average Return */}
          <div className="flex items-center gap-1.5">
            <span className="text-neutral-400 text-[11px]">
              Watchlist Avg ({metricMode === 'daily' ? '1D' : 'YTD'}):
            </span>
            <span
              className={`font-mono font-bold text-xs flex items-center gap-0.5 ${
                stats.avgReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {stats.avgReturn >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {stats.avgReturn >= 0 ? '+' : ''}
              {stats.avgReturn.toFixed(2)}%
            </span>
          </div>

          {/* Gainers vs Losers distribution */}
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="text-emerald-400 font-bold">
              {stats.gainers} {metricMode === 'daily' ? 'Up' : 'YTD Gainers'}
            </span>
            <span className="text-neutral-600">•</span>
            <span className="text-rose-400 font-bold">
              {stats.losers} {metricMode === 'daily' ? 'Down' : 'YTD Losers'}
            </span>
            {stats.flat > 0 && (
              <>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-400">{stats.flat} Flat</span>
              </>
            )}
          </div>

          {/* Top Performer badge */}
          {stats.topPerformer && (
            <div className="hidden md:flex items-center gap-1 text-[11px]">
              <span className="text-neutral-500">
                {metricMode === 'daily' ? '1D Leader:' : 'YTD Leader:'}
              </span>
              <button
                onClick={() => setSelectedSymbol(stats.topPerformer!.symbol)}
                className="font-mono font-bold text-white hover:text-blue-400 transition-colors flex items-center gap-1"
              >
                <span>{stats.topPerformer.symbol}</span>
                <span className={stats.topPerformer.displayPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {stats.topPerformer.displayPercent >= 0 ? '+' : ''}
                  {stats.topPerformer.displayPercent.toFixed(2)}%
                </span>
              </button>
            </div>
          )}

          {/* Watchlist Trading Volume & Liquidity Gauge KPI */}
          {stats.totalVolume > 0 && (
            <div className="hidden lg:flex items-center gap-1 text-[11px] font-mono text-neutral-400 pl-2 border-l border-neutral-800">
              <Droplets className="w-3 h-3 text-sky-400" />
              <span className="text-neutral-500 font-sans">Total Vol:</span>
              <span className="text-neutral-200 font-bold">
                {(stats.totalVolume / 1e6).toFixed(1)}M
              </span>
              {stats.highestVolumeStock && (
                <span className="text-neutral-500 text-[10px]">
                  (Top: <span className="text-sky-300 font-semibold">{stats.highestVolumeStock.symbol}</span>)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right side legends: Performance Scale & Volume Border Gauge */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Volume Border & Liquidity Gauge Legend */}
          {liquidityMode !== 'off' && (
            <div
              id="treemap-volume-border-legend"
              className="flex items-center gap-1.5 text-[10px] font-mono bg-neutral-900/90 border border-neutral-800 px-2 py-0.5 rounded-lg text-neutral-300"
              title="Border thickness represents relative trading volume (liquidity gauge). Thicker borders indicate higher liquidity."
            >
              <span className="text-sky-400 font-medium flex items-center gap-1 font-sans">
                <Droplets className="w-3 h-3" />
                <span className="hidden sm:inline">Volume Border:</span>
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <span className="flex items-center gap-1" title="Light Liquidity (<8M shares, 1px border)">
                  <span className="inline-block w-2.5 h-2.5 rounded-[2px] border border-white/20 bg-neutral-800" />
                  <span className="text-[9px]">1px Light</span>
                </span>
                <span className="flex items-center gap-1 text-neutral-300" title="Moderate Liquidity (8M–22M shares, 2px border)">
                  <span className="inline-block w-2.5 h-2.5 rounded-[2px] border-2 border-white/50 bg-neutral-800" />
                  <span className="text-[9px]">2px Mod</span>
                </span>
                <span className="flex items-center gap-1 text-sky-200" title="High Liquidity (22M–45M shares, 3.5px border)">
                  <span className="inline-block w-2.5 h-2.5 rounded-[2px] border-[3px] border-sky-300/80 bg-neutral-800" />
                  <span className="text-[9px]">3.5px High</span>
                </span>
                <span className="flex items-center gap-1 text-sky-300 font-bold" title="Ultra / Mega Liquidity (45M+ shares or 1.4x 30D avg, 5px border with luminous halo)">
                  <span className="inline-block w-2.5 h-2.5 rounded-[2px] border-[4px] border-sky-400 bg-neutral-800 shadow-[0_0_5px_rgba(56,189,248,0.7)]" />
                  <span className="text-[9px]">5px Ultra</span>
                </span>
              </div>
            </div>
          )}

          {/* Performance Heatmap Scale Legend */}
          <div className="flex items-center gap-1 text-[10px] font-mono">
            <span className="text-neutral-500 mr-1 hidden sm:inline font-sans">
              {metricMode === 'daily' ? 'Daily Scale:' : 'YTD Scale:'}
            </span>
            {metricMode === 'daily' ? (
              <>
                <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white font-bold">&le; -4%</span>
                <span className="px-1.5 py-0.2 rounded bg-rose-800 text-rose-200">-2%</span>
                <span className="px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">0%</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-800 text-emerald-200">+2%</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white font-bold">&ge; +4%</span>
              </>
            ) : (
              <>
                <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white font-bold">&le; -20%</span>
                <span className="px-1.5 py-0.2 rounded bg-rose-800 text-rose-200">-10%</span>
                <span className="px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">0%</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-800 text-emerald-200">+10%</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-700 text-white">+20%</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white font-bold">&ge; +40%</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Treemap Canvas Container */}
      <div className="p-3 sm:p-4 relative">
        {enrichedWatchlist.length === 0 ? (
          <div className="py-16 text-center text-neutral-400 space-y-3">
            <Layers className="w-10 h-10 mx-auto text-neutral-600" />
            <h3 className="text-sm font-bold text-white">Your Watchlist Heatmap is Empty</h3>
            <p className="text-xs text-neutral-400 max-w-md mx-auto">
              Add monitored stocks to generate your personalized real-time performance treemap heatmap.
            </p>
            {popularSuggestions.length > 0 && (
              <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
                <span className="text-xs text-neutral-400">Quick add:</span>
                {popularSuggestions.slice(0, 5).map((sym) => (
                  <button
                    key={sym}
                    onClick={() => handleQuickAdd(sym)}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-blue-600 text-neutral-200 hover:text-white text-xs font-mono font-semibold transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{sym}</span>
                  </button>
                ))}
              </div>
            )}
            <div>
              <button
                onClick={() => setIsSearchOpen(true)}
                className="mt-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Search All Securities</span>
              </button>
            </div>
          </div>
        ) : filteredWatchlist.length === 0 ? (
          <div className="py-16 text-center text-neutral-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-neutral-800/80 border border-neutral-700/60 flex items-center justify-center mx-auto text-neutral-400">
              <Filter className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-white">No Matching Stocks in Watchlist</h3>
            <p className="text-xs text-neutral-400 max-w-md mx-auto">
              No securities match {searchQuery ? (
                <>query &ldquo;<span className="text-blue-400 font-semibold">{searchQuery}</span>&rdquo;</>
              ) : ''}
              {selectedSectorFilter !== 'ALL' ? (
                <> {searchQuery ? 'in ' : ''}sector &ldquo;<span className="text-blue-400 font-semibold">{selectedSectorFilter}</span>&rdquo;</>
              ) : ''} by ticker symbol or sector name.
            </p>
            <div className="pt-2">
              <button
                id="treemap-reset-search-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSectorFilter('ALL');
                }}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 border border-neutral-700 shadow-sm"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Search Filter</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="relative w-full overflow-hidden rounded-xl bg-neutral-950 border border-neutral-850 select-none"
            style={{ height: `${dimensions.height}px` }}
          >
            {/* Sector Background Group Bounding Boxes (if grouped by sector) */}
            {groupingMode === 'sector' &&
              treemapLayout &&
              treemapLayout.children &&
              treemapLayout.children.map((sectorNode) => {
                const sWidth = Math.max(0, (sectorNode.x1 || 0) - (sectorNode.x0 || 0));
                const sHeight = Math.max(0, (sectorNode.y1 || 0) - (sectorNode.y0 || 0));
                if (sWidth < 10 || sHeight < 10) return null;

                const sectorName = sectorNode.data.sectorName || sectorNode.data.name;
                const childCount = sectorNode.children?.length || 0;

                return (
                  <div
                    key={`sector-${sectorName}`}
                    className="absolute pointer-events-none border border-neutral-800/60 rounded-lg overflow-hidden treemap-sector-transition"
                    style={{
                      left: `${sectorNode.x0}px`,
                      top: `${sectorNode.y0}px`,
                      width: `${sWidth}px`,
                      height: `${sHeight}px`,
                    }}
                  >
                    {sWidth > 70 && sHeight > 24 && (
                      <div className="absolute top-1 left-2 text-[10px] font-bold text-neutral-400 uppercase tracking-wider truncate max-w-[90%] font-sans transition-colors duration-500">
                        {sectorName} ({childCount})
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Treemap Leaf Stock Tiles */}
            {treemapLayout &&
              treemapLayout.leaves().map((leafNode) => {
                const w = Math.max(0, (leafNode.x1 || 0) - (leafNode.x0 || 0));
                const h = Math.max(0, (leafNode.y1 || 0) - (leafNode.y0 || 0));
                if (w < 4 || h < 4) return null;

                const data = leafNode.data;
                const symbol = data.symbol || data.name || '';
                const activePct = data.displayPercent ?? (metricMode === 'ytd' ? data.ytdChangePercent : data.changePercent) ?? 0;
                const dailyPct = data.changePercent ?? 0;
                const ytdPct = data.ytdChangePercent ?? 0;
                const price = data.price ?? 0;
                const name = data.stockName || symbol;
                const colors = getColorStyle(activePct, metricMode);
                const isSelected = selectedSymbol === symbol;
                const tickDir = data.tickDirection;
                const hasAlerts = (data.alertsCount || 0) > 0;

                // Dynamic density sizing logic
                const isVerySmall = w < 55 || h < 38;
                const isSmall = !isVerySmall && (w < 85 || h < 55);
                const isMedium = !isVerySmall && !isSmall && (w < 140 || h < 85);
                const isLarge = !isVerySmall && !isSmall && !isMedium;

                // Liquidity overlay & border thickness calculations
                const showBorders = liquidityMode === 'both' || liquidityMode === 'borders';
                const showOverlay = liquidityMode === 'both' || liquidityMode === 'overlay';
                const tier = data.liquidityTier || 'low';
                const rawBorderWidth = data.borderWidthPx || 1;
                const effectiveBorderWidth = showBorders ? rawBorderWidth : 1;

                // Border color & luminous glow based on liquidity tier
                let borderStroke = colors.hex;
                let insetGlow = '';

                if (showBorders) {
                  if (tier === 'ultra') {
                    borderStroke = '#38bdf8'; // Sky-400 vivid highlight
                    insetGlow = ', 0 0 10px rgba(56, 189, 248, 0.45)';
                  } else if (tier === 'high') {
                    borderStroke = 'rgba(186, 230, 253, 0.8)'; // Sky-200 crisp bright outline
                    insetGlow = ', 0 0 5px rgba(56, 189, 248, 0.2)';
                  } else if (tier === 'moderate') {
                    borderStroke = 'rgba(255, 255, 255, 0.45)';
                  } else {
                    borderStroke = 'rgba(255, 255, 255, 0.15)';
                  }
                }

                let cellBoxShadow = `inset 0 0 0 ${effectiveBorderWidth}px ${borderStroke}${insetGlow}`;
                if (isSelected) {
                  cellBoxShadow = `0 0 0 2px #60a5fa, inset 0 0 0 ${Math.max(2, effectiveBorderWidth)}px ${borderStroke}${insetGlow}`;
                }

                return (
                  <div
                    key={symbol}
                    id={`treemap-tile-${symbol}`}
                    onClick={() => setSelectedSymbol(symbol)}
                    onMouseEnter={() => {
                      setHoveredNode({
                        leaf: {
                          symbol,
                          name,
                          price,
                          changePercent: dailyPct,
                          change: data.change ?? 0,
                          ytdChangePercent: ytdPct,
                          displayPercent: activePct,
                          marketCap: data.marketCap ?? 0,
                          volume: data.volume ?? 0,
                          avgVolume: data.avgVolume,
                          volRatioToAvg: data.volRatioToAvg,
                          volumeScore: data.volumeScore,
                          liquidityTier: data.liquidityTier,
                          liquidityLabel: data.liquidityLabel,
                          borderWidthPx: data.borderWidthPx,
                          volumeRank: data.volumeRank,
                          volumePercentile: data.volumePercentile,
                          sector: data.sector ?? 'General',
                          aiSignal: data.aiSignal,
                          value: data.value ?? 1,
                          tickDirection: tickDir,
                          alertsCount: data.alertsCount ?? 0,
                          isCurrentStock: isSelected,
                          fiftyTwoWeekHigh: data.fiftyTwoWeekHigh,
                          fiftyTwoWeekLow: data.fiftyTwoWeekLow,
                        },
                        x: leafNode.x0 + w / 2,
                        y: leafNode.y0,
                      });
                    }}
                    onMouseLeave={() => setHoveredNode(null)}
                    style={{
                      left: `${leafNode.x0}px`,
                      top: `${leafNode.y0}px`,
                      width: `${w}px`,
                      height: `${h}px`,
                      backgroundColor: colors.hex,
                      borderColor: isSelected ? '#ffffff' : (showBorders && tier === 'ultra' ? '#38bdf8' : colors.hex),
                      boxShadow: cellBoxShadow,
                    }}
                    className={`absolute cursor-pointer treemap-cell-transition rounded-lg p-1.5 flex flex-col justify-between overflow-hidden shadow-sm hover:z-30 hover:scale-[1.015] hover:shadow-xl hover:brightness-110 border ${
                      isSelected
                        ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-neutral-950 z-20 border-white'
                        : `${colors.border}/60`
                    }`}
                  >
                    {/* Top Row: Symbol, Liquidity Badge & Alert indicator */}
                    <div className="flex items-start justify-between gap-1 w-full overflow-hidden">
                      <div className="flex items-center gap-1 overflow-hidden">
                        <span
                          className={`font-black font-mono tracking-tight leading-tight transition-colors duration-500 ${
                            colors.text
                          } ${
                            isVerySmall
                              ? 'text-[10px]'
                              : isSmall
                              ? 'text-xs'
                              : isMedium
                              ? 'text-sm'
                              : 'text-base'
                          }`}
                        >
                          {symbol}
                        </span>

                        {/* Selected Indicator Dot */}
                        {isSelected && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-blue-300 animate-ping flex-shrink-0"
                            title="Currently Selected in Dashboard"
                          />
                        )}

                        {/* Relative Volume Liquidity Badge (Overlay Mode) */}
                        {showOverlay && !isVerySmall && (
                          <div
                            className={`flex items-center gap-0.5 px-1 py-0.5 rounded font-mono font-bold leading-none select-none transition-colors ${
                              tier === 'ultra'
                                ? 'bg-sky-950/90 text-sky-200 border border-sky-400/50 shadow-[0_0_6px_rgba(56,189,248,0.4)]'
                                : tier === 'high'
                                ? 'bg-black/50 text-sky-200 border border-sky-500/30'
                                : tier === 'moderate'
                                ? 'bg-black/40 text-neutral-300 border border-white/10'
                                : 'bg-black/30 text-neutral-400 border border-white/5'
                            } ${isSmall ? 'text-[8px]' : 'text-[9px]'}`}
                            title={`Trading Volume: ${(data.volume! / 1e6).toFixed(1)}M shares (${(data.volRatioToAvg || 1).toFixed(1)}x 30D avg)`}
                          >
                            <Activity className="w-2.5 h-2.5 text-sky-400 flex-shrink-0" />
                            <span>{(data.volume! / 1e6).toFixed(1)}M</span>
                          </div>
                        )}

                        {/* Very Small tile volume indicator */}
                        {showOverlay && isVerySmall && w >= 46 && (
                          <span
                            className={`text-[7px] font-mono leading-none ${
                              tier === 'ultra' ? 'text-sky-300 font-bold' : tier === 'high' ? 'text-sky-200' : 'text-neutral-400 opacity-80'
                            }`}
                            title={`Volume: ${(data.volume! / 1e6).toFixed(0)}M`}
                          >
                            {(data.volume! / 1e6).toFixed(0)}M
                          </span>
                        )}
                      </div>

                      {/* Active Alert Icon badge */}
                      {hasAlerts && !isVerySmall && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            openAlertModal(symbol);
                          }}
                          className="p-0.5 rounded bg-black/30 hover:bg-black/50 text-amber-300 transition-colors flex-shrink-0"
                          title="Active Price Alert configured"
                        >
                          <Bell className="w-2.5 h-2.5" />
                        </div>
                      )}
                    </div>

                    {/* Middle: Company Name & Secondary Metric (on larger tiles) */}
                    {isLarge && (
                      <div className="space-y-0.5">
                        <div
                          className={`text-[10px] font-sans truncate leading-tight ${colors.subtext}`}
                        >
                          {name}
                        </div>
                        <div className="text-[9px] font-mono opacity-80 flex items-center gap-1">
                          <span className="uppercase text-[8px] tracking-wider opacity-70">
                            {metricMode === 'daily' ? 'YTD:' : '1D:'}
                          </span>
                          <span className={metricMode === 'daily' ? (ytdPct >= 0 ? 'text-emerald-300' : 'text-rose-300') : (dailyPct >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
                            {metricMode === 'daily' ? (ytdPct >= 0 ? '+' : '') + ytdPct.toFixed(1) + '%' : (dailyPct >= 0 ? '+' : '') + dailyPct.toFixed(1) + '%'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Bottom: Price and Primary Active Performance % */}
                    <div className="w-full">
                      {!isVerySmall && (
                        <div
                          className={`font-mono leading-none transition-colors duration-500 ${colors.subtext} ${
                            isSmall ? 'text-[10px]' : 'text-xs'
                          }`}
                        >
                          ₹{(price ?? 0).toFixed(2)}
                        </div>
                      )}

                      <div
                        className={`font-mono font-bold leading-none mt-0.5 flex items-center gap-1 transition-colors duration-500 ${
                          colors.text
                        } ${isVerySmall ? 'text-[9px]' : isSmall ? 'text-[11px]' : 'text-xs sm:text-sm'}`}
                      >
                        <span className="text-[8px] uppercase tracking-tighter opacity-75 font-sans font-semibold transition-opacity duration-300">
                          {metricMode === 'daily' ? '1D' : 'YTD'}
                        </span>
                        <span>
                          {activePct >= 0 ? '+' : ''}
                          {(activePct ?? 0).toFixed(2)}%
                        </span>
                      </div>
                    </div>

                    {/* Ultra Liquidity Radiant Sheen Overlay */}
                    {showOverlay && tier === 'ultra' && (
                      <div className="absolute top-0 right-0 w-12 h-12 pointer-events-none bg-gradient-to-bl from-sky-400/25 via-sky-400/5 to-transparent rounded-tr-lg" />
                    )}

                    {/* Bottom Liquidity Meter Progress Line */}
                    {showOverlay && (
                      <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-black/50 overflow-hidden pointer-events-none z-10">
                        <div
                          className={`h-full transition-all duration-500 ${
                            tier === 'ultra'
                              ? 'bg-gradient-to-r from-cyan-400 to-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]'
                              : tier === 'high'
                              ? 'bg-gradient-to-r from-sky-400 to-blue-400'
                              : tier === 'moderate'
                              ? 'bg-neutral-300/80'
                              : 'bg-neutral-600/50'
                          }`}
                          style={{ width: `${Math.max(8, Math.min(100, (data.volumeScore || 0.1) * 100))}%` }}
                        />
                      </div>
                    )}

                    {/* Live Tick Flash Indicator */}
                    {tickDir === 'up' && (
                      <div className="absolute inset-0 bg-emerald-400/25 pointer-events-none animate-pulse duration-300 rounded-lg" />
                    )}
                    {tickDir === 'down' && (
                      <div className="absolute inset-0 bg-rose-400/25 pointer-events-none animate-pulse duration-300 rounded-lg" />
                    )}
                  </div>
                );
              })}

            {/* Hover Tooltip Overlay */}
            {hoveredNode && (
              <div
                className="absolute z-50 pointer-events-none -translate-x-1/2 -translate-y-full mb-2 bg-neutral-900/95 border border-neutral-700 text-white rounded-xl shadow-2xl p-3 text-xs backdrop-blur-md w-64 animate-in fade-in zoom-in-95 duration-150"
                style={{
                  left: `${Math.min(
                    Math.max(hoveredNode.x, 130),
                    dimensions.width - 130
                  )}px`,
                  top: `${Math.max(hoveredNode.y - 6, 120)}px`,
                }}
              >
                {/* Header with Symbol, Name, Live Price and Active Horizon Badge */}
                <div className="flex items-start justify-between gap-2 border-b border-neutral-800 pb-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-sm font-mono text-white">
                        {hoveredNode.leaf.symbol}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                          hoveredNode.leaf.displayPercent >= 0
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {metricMode === 'daily' ? '1D ' : 'YTD '}
                        {hoveredNode.leaf.displayPercent >= 0 ? '+' : ''}
                        {(hoveredNode.leaf.displayPercent ?? 0).toFixed(2)}%
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate max-w-[170px]">
                      {hoveredNode.leaf.name}
                    </div>
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-sm font-bold text-white">
                      ₹{(hoveredNode.leaf.price ?? 0).toFixed(2)}
                    </div>
                    <div
                      className={`text-[10px] ${
                        hoveredNode.leaf.change >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredNode.leaf.change >= 0 ? '+' : ''}₹{(hoveredNode.leaf.change ?? 0).toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Dual Horizon Matrix: Daily Return vs YTD Trend */}
                <div className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-neutral-950/70 border border-neutral-800/80 my-2">
                  <div
                    className={`p-1.5 rounded transition-all ${
                      metricMode === 'daily'
                        ? 'bg-neutral-850 border border-blue-500/30'
                        : 'border border-transparent'
                    }`}
                  >
                    <div className="text-[9px] text-neutral-400 font-medium flex items-center gap-1 uppercase tracking-wider">
                      <Clock className="w-2.5 h-2.5 text-blue-400" />
                      <span>Daily Return</span>
                    </div>
                    <div
                      className={`font-mono font-bold text-xs mt-0.5 ${
                        hoveredNode.leaf.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredNode.leaf.changePercent >= 0 ? '+' : ''}
                      {(hoveredNode.leaf.changePercent ?? 0).toFixed(2)}%
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      {hoveredNode.leaf.change >= 0 ? '+' : ''}₹{(hoveredNode.leaf.change ?? 0).toFixed(2)}
                    </div>
                  </div>

                  <div
                    className={`p-1.5 rounded transition-all ${
                      metricMode === 'ytd'
                        ? 'bg-neutral-850 border border-blue-500/30'
                        : 'border border-transparent'
                    }`}
                  >
                    <div className="text-[9px] text-neutral-400 font-medium flex items-center gap-1 uppercase tracking-wider">
                      <Calendar className="w-2.5 h-2.5 text-blue-400" />
                      <span>YTD Trend</span>
                    </div>
                    <div
                      className={`font-mono font-bold text-xs mt-0.5 ${
                        hoveredNode.leaf.ytdChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredNode.leaf.ytdChangePercent >= 0 ? '+' : ''}
                      {(hoveredNode.leaf.ytdChangePercent ?? 0).toFixed(2)}%
                    </div>
                    <div className="text-[9px] text-neutral-400 truncate">
                      {hoveredNode.leaf.ytdChangePercent >= 35
                        ? 'Market Outperformer'
                        : hoveredNode.leaf.ytdChangePercent >= 15
                        ? 'Strong Momentum'
                        : hoveredNode.leaf.ytdChangePercent >= 0
                        ? 'Moderate Bull'
                        : 'YTD Correction'}
                    </div>
                  </div>
                </div>

                {/* Relative Volume & Liquidity Gauge Breakdown */}
                <div className="py-2 border-t border-neutral-800/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[10px] text-neutral-400 font-medium">
                      <Droplets className="w-3 h-3 text-sky-400" />
                      <span>Liquidity Gauge</span>
                    </div>
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                        hoveredNode.leaf.liquidityTier === 'ultra'
                          ? 'bg-sky-500/20 text-sky-300 border-sky-400/40 shadow-[0_0_6px_rgba(56,189,248,0.3)]'
                          : hoveredNode.leaf.liquidityTier === 'high'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                          : hoveredNode.leaf.liquidityTier === 'moderate'
                          ? 'bg-neutral-800 text-neutral-300 border-neutral-700'
                          : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                      }`}
                    >
                      {hoveredNode.leaf.liquidityLabel || 'Light Liquidity'}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between font-mono text-[11px]">
                    <div className="text-white font-bold">
                      {(hoveredNode.leaf.volume / 1e6).toFixed(1)}M{' '}
                      <span className="text-[9px] text-neutral-400 font-normal">shares</span>
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      {hoveredNode.leaf.volRatioToAvg ? (
                        <span className={hoveredNode.leaf.volRatioToAvg >= 1.2 ? 'text-sky-300 font-semibold' : ''}>
                          {hoveredNode.leaf.volRatioToAvg}x vs 30D avg
                        </span>
                      ) : (
                        <span>Rank #{hoveredNode.leaf.volumeRank || 1}</span>
                      )}
                    </div>
                  </div>

                  {/* Volume Meter Progress Bar */}
                  <div className="space-y-0.5">
                    <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          hoveredNode.leaf.liquidityTier === 'ultra'
                            ? 'bg-gradient-to-r from-cyan-400 to-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.8)]'
                            : hoveredNode.leaf.liquidityTier === 'high'
                            ? 'bg-gradient-to-r from-sky-400 to-blue-400'
                            : hoveredNode.leaf.liquidityTier === 'moderate'
                            ? 'bg-neutral-400'
                            : 'bg-neutral-600'
                        }`}
                        style={{ width: `${Math.max(8, Math.min(100, (hoveredNode.leaf.volumeScore || 0.1) * 100))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-neutral-500 font-mono">
                      <span>Border: {hoveredNode.leaf.borderWidthPx || 1}px gauge</span>
                      <span>Top {hoveredNode.leaf.volumePercentile || 50}% volume</span>
                    </div>
                  </div>
                </div>

                {/* Metadata Details */}
                <div className="grid grid-cols-2 gap-1.5 py-1 text-[11px] text-neutral-300 font-sans border-t border-neutral-800/80">
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Sector</span>
                    <span className="font-semibold truncate block">
                      {hoveredNode.leaf.sector}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Market Cap</span>
                    <span className="font-mono font-semibold">
                      ${(hoveredNode.leaf.marketCap / 1e9).toFixed(1)}B
                    </span>
                  </div>
                  {hoveredNode.leaf.aiSignal && (
                    <div className="col-span-2 pt-1 border-t border-neutral-800/80 flex items-center justify-between">
                      <span className="text-neutral-400 text-[10px]">AI Signal</span>
                      <span
                        className={`font-semibold text-[10px] px-1.5 py-0.2 rounded ${
                          hoveredNode.leaf.aiSignal.direction === 'BULLISH'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {hoveredNode.leaf.aiSignal.direction} ({hoveredNode.leaf.aiSignal.score}%)
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-1.5 border-t border-neutral-800/80 flex items-center justify-between text-[10px] text-neutral-400">
                  <span>Click tile to analyze</span>
                  <span className="text-blue-400 font-semibold flex items-center gap-0.5">
                    <span>Chart & ML</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Heatmap Footer Actions & Quick Add */}
      <div className="px-5 py-3 bg-neutral-950/60 border-t border-neutral-800/80 flex items-center justify-between gap-3 text-xs flex-wrap">
        <div className="flex items-center gap-2 text-neutral-400 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
            <span className="text-[11px]">
              {metricMode === 'daily'
                ? `Real-time squarified daily treemap. Color-mapped from deep red (-4%) to vibrant emerald (+4%).`
                : `Macro Year-to-Date trend treemap. Color-mapped from deep red (-35%) to outperforming emerald (+40%+).`}{' '}
              Sized by {sizingMode === 'marketCap' ? 'market cap' : sizingMode === 'volume' ? 'trading volume' : 'equal weight'}.
              {liquidityMode !== 'off' && ` Border thickness (1px–5px) indicates relative trading volume & liquidity.`}
            </span>
          </div>
          <span className="text-neutral-600 hidden md:inline">&bull;</span>
          <span className="text-[11px] font-mono text-neutral-500 hidden md:inline">
            Synced: {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>

        {popularSuggestions.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-neutral-400 font-semibold mr-0.5">Add to Watchlist:</span>
            {popularSuggestions.slice(0, 4).map((sym) => (
              <button
                key={sym}
                onClick={() => handleQuickAdd(sym)}
                className="px-2 py-0.5 rounded-md bg-neutral-800/90 hover:bg-blue-600 hover:text-white text-neutral-300 font-mono text-[11px] transition-colors border border-neutral-700/60 flex items-center gap-0.5"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>{sym}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

