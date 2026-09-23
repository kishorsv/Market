import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary, SectorPerformance } from '../../types/stock';
import {
  Layers,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
  ChevronRight,
  Search,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sparkles,
  BarChart2,
  DollarSign,
  Activity,
  CheckCircle2,
  ExternalLink,
  Info,
  X,
  Compass,
} from 'lucide-react';

export type TimeframeMode = '1D' | '1W' | '1M' | '1Y';
export type SizingMode = 'marketCap' | 'volume' | 'equal';

interface SectorNode {
  type: 'sector';
  id: string;
  name: string;
  changePercent: number; // calculated according to active timeframe
  change1D: number;
  change1W: number;
  change1M: number;
  change1Y: number;
  marketCapTrillion: number;
  topStockSymbol: string;
  topStockChange: number;
  status: 'LEADER' | 'OUTPERFORMER' | 'NEUTRAL' | 'UNDERPERFORMER' | 'LAGGARD';
  stocksCount: number;
  totalMarketCap: number;
  totalVolume: number;
  value: number;
}

interface StockLeafNode {
  type: 'stock';
  id: string;
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  change: number;
  ytdChangePercent: number;
  marketCap: number;
  volume: number;
  sector: string;
  industry: string;
  aiSignal?: {
    direction: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    score: number;
    confidence?: string;
  };
  value: number;
  isCurrentStock: boolean;
}

type HierarchyDatum =
  | { id: 'root'; type: 'root'; name: 'Market'; children: (SectorNode | StockLeafNode)[] }
  | SectorNode
  | StockLeafNode;

export const MarketSectorTreemapHeatmap: React.FC = () => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    livePrices,
    addNotification,
    refreshStockData,
  } = useApp();

  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 800,
    height: 420,
  });

  // State
  const [sectors, setSectors] = useState<SectorPerformance[]>([]);
  const [catalogStocks, setCatalogStocks] = useState<StockSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [timeAgo, setTimeAgo] = useState<string>('Just now');

  // Interactive Heatmap Controls
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<TimeframeMode>('1D');
  const [sizingMode, setSizingMode] = useState<SizingMode>('marketCap');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Hover Tooltip
  const [hoveredItem, setHoveredItem] = useState<{
    item: SectorNode | StockLeafNode;
    x: number;
    y: number;
  } | null>(null);

  // Fetch Sectors & Stocks
  const loadMarketData = useCallback(async (isManual: boolean = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const [overviewData, stocksData] = await Promise.all([
        api.getMarketOverview(),
        api.searchStocks(''),
      ]);

      setSectors(overviewData.sectors || []);
      setCatalogStocks(stocksData || []);
      const now = new Date();
      setLastUpdated(now);

      if (isManual && addNotification) {
        addNotification(
          'success',
          'Sector Heatmap Synchronized',
          `Refreshed ${overviewData.sectors.length} sectors and ${stocksData.length} securities at ${now.toLocaleTimeString()}`
        );
      }
    } catch (err) {
      console.error('Failed to load market sector data:', err);
      if (isManual && addNotification) {
        addNotification('error', 'Sync Failed', 'Could not refresh market sector intelligence.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [addNotification]);

  useEffect(() => {
    loadMarketData(false);
  }, [loadMarketData]);

  // Relative time ticker
  useEffect(() => {
    const updateTime = () => {
      const diffSec = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
      if (diffSec < 5) setTimeAgo('Just now');
      else if (diffSec < 60) setTimeAgo(`${diffSec}s ago`);
      else if (diffSec < 3600) setTimeAgo(`${Math.floor(diffSec / 60)}m ago`);
      else setTimeAgo(lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 2500);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  // ResizeObserver for canvas dimensions
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const entry = entries[0];
      const width = entry.contentRect.width;
      const height = isExpanded ? 580 : 420;
      if (width > 0) {
        setDimensions({ width, height });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [isExpanded]);

  // Helper to map stocks to sectors cleanly
  const normalizedSectorMap = useMemo(() => {
    const map = new Map<string, StockSummary[]>();
    
    // Group stocks by their sector
    catalogStocks.forEach((stock) => {
      // Find closest matching sector name from sectors list
      let matchedSector = sectors.find(
        (s) =>
          s.sector.toLowerCase() === stock.sector.toLowerCase() ||
          s.sector.toLowerCase().includes(stock.sector.toLowerCase()) ||
          stock.sector.toLowerCase().includes(s.sector.toLowerCase())
      );

      // Specific fallbacks for well-known aliases
      if (!matchedSector) {
        if (stock.sector === 'Technology') {
          matchedSector = sectors.find((s) => s.sector.includes('Technology'));
        } else if (stock.sector === 'Energy & Conglomerate') {
          matchedSector = sectors.find((s) => s.sector.includes('Energy'));
        }
      }

      const secName = matchedSector ? matchedSector.sector : stock.sector;
      if (!map.has(secName)) {
        map.set(secName, []);
      }
      map.get(secName)!.push(stock);
    });

    return map;
  }, [catalogStocks, sectors]);

  // Calculate sector performance and sizing values based on active timeframe and sizing mode
  const sectorNodes: SectorNode[] = useMemo(() => {
    return sectors.map((sec) => {
      let changePercent = sec.change1D;
      if (timeframe === '1W') changePercent = sec.change1W;
      else if (timeframe === '1M') changePercent = sec.change1M;
      else if (timeframe === '1Y') changePercent = sec.change1Y;

      const matchedStocks = normalizedSectorMap.get(sec.sector) || [];
      const totalCap = matchedStocks.reduce((acc, s) => acc + (s.marketCap || 0), sec.marketCapTrillion * 1e12);
      const totalVol = matchedStocks.reduce((acc, s) => acc + (s.volume || 0), 25_000_000);

      let value = totalCap;
      if (sizingMode === 'volume') {
        value = Math.max(1_000_000, totalVol);
      } else if (sizingMode === 'equal') {
        value = 100;
      }

      return {
        type: 'sector',
        id: `sec-${sec.sector}`,
        name: sec.sector,
        changePercent,
        change1D: sec.change1D,
        change1W: sec.change1W,
        change1M: sec.change1M,
        change1Y: sec.change1Y,
        marketCapTrillion: sec.marketCapTrillion,
        topStockSymbol: sec.topStockSymbol,
        topStockChange: sec.topStockChange,
        status: sec.status,
        stocksCount: matchedStocks.length,
        totalMarketCap: totalCap,
        totalVolume: totalVol,
        value,
      };
    });
  }, [sectors, timeframe, sizingMode, normalizedSectorMap]);

  // Stocks for the drilled-down sector
  const stockNodes: StockLeafNode[] = useMemo(() => {
    if (!selectedSector) return [];

    const stocksInSector = normalizedSectorMap.get(selectedSector) || [];

    return stocksInSector.map((stock) => {
      const live = livePrices[stock.symbol];
      const price = live?.price ?? stock.price;
      const changePercent = live?.changePercent ?? stock.changePercent;
      const change = live?.change ?? stock.change;

      let value = stock.marketCap || 50_000_000_000;
      if (sizingMode === 'volume') {
        value = Math.max(500_000, stock.volume || 5_000_000);
      } else if (sizingMode === 'equal') {
        value = 100;
      }

      return {
        type: 'stock',
        id: `stock-${stock.symbol}`,
        symbol: stock.symbol,
        name: stock.name,
        price,
        changePercent,
        change,
        ytdChangePercent: stock.ytdChangePercent ?? 0,
        marketCap: stock.marketCap,
        volume: stock.volume,
        sector: selectedSector,
        industry: stock.industry,
        aiSignal: stock.aiSignal
          ? {
              direction: stock.aiSignal.direction,
              score: stock.aiSignal.score,
              confidence: stock.aiSignal.confidence,
            }
          : undefined,
        value,
        isCurrentStock: stock.symbol === selectedSymbol,
      };
    });
  }, [selectedSector, normalizedSectorMap, livePrices, sizingMode, selectedSymbol]);

  // Filtered nodes based on search query
  const displayNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (selectedSector) {
      // Level 1: Inside a sector
      if (!q) return stockNodes;
      return stockNodes.filter(
        (s) =>
          s.symbol.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.industry.toLowerCase().includes(q)
      );
    } else {
      // Level 0: All Sectors
      if (!q) return sectorNodes;
      return sectorNodes.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.topStockSymbol.toLowerCase().includes(q)
      );
    }
  }, [selectedSector, searchQuery, stockNodes, sectorNodes]);

  // D3 Squarified Treemap Layout calculation
  const treemapResult = useMemo(() => {
    if (!dimensions.width || !dimensions.height || displayNodes.length === 0) {
      return null;
    }

    const rootData: HierarchyDatum = {
      id: 'root',
      type: 'root',
      name: 'Market',
      children: displayNodes,
    };

    const root = d3
      .hierarchy<HierarchyDatum>(rootData)
      .sum((d) => ('value' in d ? d.value : 0))
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    const treemap = d3
      .treemap<HierarchyDatum>()
      .size([dimensions.width, dimensions.height])
      .paddingInner(4)
      .paddingOuter(4)
      .tile(d3.treemapSquarify.ratio(1.33));

    treemap(root);

    return root.leaves();
  }, [dimensions, displayNodes]);

  // Color generator for institutional financial performance
  const getPerformanceColor = (changePercent: number): {
    bg: string;
    border: string;
    text: string;
    badgeBg: string;
  } => {
    if (changePercent >= 3.0) {
      return {
        bg: 'bg-emerald-700/80 hover:bg-emerald-600/90',
        border: 'border-emerald-500/70',
        text: 'text-emerald-100',
        badgeBg: 'bg-emerald-500/30 text-emerald-200 border-emerald-400/40',
      };
    }
    if (changePercent >= 1.5) {
      return {
        bg: 'bg-emerald-800/75 hover:bg-emerald-700/85',
        border: 'border-emerald-500/50',
        text: 'text-emerald-200',
        badgeBg: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/30',
      };
    }
    if (changePercent > 0.15) {
      return {
        bg: 'bg-emerald-950/80 hover:bg-emerald-900/85',
        border: 'border-emerald-600/40',
        text: 'text-emerald-300',
        badgeBg: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30',
      };
    }
    if (changePercent >= -0.15) {
      return {
        bg: 'bg-neutral-900/90 hover:bg-neutral-850',
        border: 'border-neutral-700/60',
        text: 'text-neutral-300',
        badgeBg: 'bg-neutral-800 text-neutral-300 border-neutral-700',
      };
    }
    if (changePercent > -1.5) {
      return {
        bg: 'bg-rose-950/80 hover:bg-rose-900/85',
        border: 'border-rose-600/40',
        text: 'text-rose-300',
        badgeBg: 'bg-rose-600/20 text-rose-300 border-rose-500/30',
      };
    }
    if (changePercent > -3.0) {
      return {
        bg: 'bg-rose-900/75 hover:bg-rose-800/85',
        border: 'border-rose-500/50',
        text: 'text-rose-200',
        badgeBg: 'bg-rose-500/25 text-rose-300 border-rose-400/30',
      };
    }
    return {
      bg: 'bg-rose-700/80 hover:bg-rose-600/90',
      border: 'border-rose-500/70',
      text: 'text-rose-100',
      badgeBg: 'bg-rose-500/30 text-rose-200 border-rose-400/40',
    };
  };

  // Handle drilldown / stock selection
  const handleTileClick = (datum: HierarchyDatum) => {
    if (datum.id === 'root') return;

    if (datum.type === 'sector') {
      // Drill down into sector
      setSelectedSector(datum.name);
      setSearchQuery('');
      setHoveredItem(null);
    } else if (datum.type === 'stock') {
      // Select stock in workspace
      setSelectedSymbol(datum.symbol);
      if (refreshStockData) {
        refreshStockData(datum.symbol);
      }
      if (addNotification) {
        addNotification(
          'info',
          `Active Stock: ${datum.symbol}`,
          `Focused workspace intelligence on ${datum.name} (${datum.symbol})`
        );
      }
    }
  };

  // Back to all sectors
  const handleBackToAllSectors = () => {
    setSelectedSector(null);
    setSearchQuery('');
    setHoveredItem(null);
  };

  // Active sector data
  const currentSectorData = useMemo(() => {
    if (!selectedSector) return null;
    return sectorNodes.find((s) => s.name === selectedSector);
  }, [selectedSector, sectorNodes]);

  return (
    <div
      id="market-sector-heatmap-section"
      className="bg-neutral-900/90 border border-neutral-800/80 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4 backdrop-blur-md"
    >
      {/* Heatmap Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-neutral-800 pb-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-inner">
            <Layers className="w-4 h-4" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wide flex items-center gap-1.5">
                Market Sector Heatmap
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  D3 Squarified
                </span>
              </h2>
            </div>
            <p className="text-[11px] text-neutral-400">
              {selectedSector ? (
                <span>
                  Drilled into <span className="text-cyan-300 font-semibold">{selectedSector}</span> constituent equities
                </span>
              ) : (
                'Real-time sector performance treemap with 1-click stock drill-down'
              )}
            </p>
          </div>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Selector */}
          <div className="flex items-center bg-neutral-950/80 p-0.5 rounded-lg border border-neutral-800 text-[11px] font-mono">
            {(['1D', '1W', '1M', '1Y'] as TimeframeMode[]).map((tf) => (
              <button
                key={tf}
                id={`heatmap-tf-${tf.toLowerCase()}`}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-1 rounded-md transition-all font-semibold ${
                  timeframe === tf
                    ? 'bg-cyan-500 text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Sizing Selector */}
          <div className="hidden sm:flex items-center bg-neutral-950/80 p-0.5 rounded-lg border border-neutral-800 text-[11px]">
            <button
              onClick={() => setSizingMode('marketCap')}
              title="Tile size weighted by Market Capitalization"
              className={`px-2 py-1 rounded-md transition-all font-mono ${
                sizingMode === 'marketCap'
                  ? 'bg-neutral-800 text-cyan-300 font-semibold border border-neutral-700'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Mkt Cap
            </button>
            <button
              onClick={() => setSizingMode('volume')}
              title="Tile size weighted by Trading Volume"
              className={`px-2 py-1 rounded-md transition-all font-mono ${
                sizingMode === 'volume'
                  ? 'bg-neutral-800 text-cyan-300 font-semibold border border-neutral-700'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Volume
            </button>
            <button
              onClick={() => setSizingMode('equal')}
              title="Equal size tiles"
              className={`px-2 py-1 rounded-md transition-all font-mono ${
                sizingMode === 'equal'
                  ? 'bg-neutral-800 text-cyan-300 font-semibold border border-neutral-700'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Equal
            </button>
          </div>

          {/* Refresh Action */}
          <button
            id="heatmap-refresh-btn"
            onClick={() => loadMarketData(true)}
            disabled={isRefreshing || isLoading}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-300 hover:text-white hover:border-neutral-700 transition-all disabled:opacity-50"
            title="Refresh market sector data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden md:inline font-mono">{timeAgo}</span>
          </button>

          {/* Expand/Collapse Fullscreen Canvas */}
          <button
            id="heatmap-expand-btn"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700 transition-all"
            title={isExpanded ? 'Collapse view' : 'Expand view'}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Breadcrumb Navigation & Quick Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center flex-wrap gap-1.5 text-xs font-medium">
          <button
            id="heatmap-breadcrumb-all-sectors"
            onClick={handleBackToAllSectors}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              !selectedSector
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-semibold'
                : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            <span>All Sectors ({sectorNodes.length})</span>
          </button>

          {selectedSector && currentSectorData && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-600" />
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/40 text-cyan-300">
                <span className="font-bold">{selectedSector}</span>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                    currentSectorData.changePercent >= 0
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {currentSectorData.changePercent >= 0 ? '+' : ''}
                  {currentSectorData.changePercent.toFixed(2)}%
                </span>
                <span className="text-[11px] text-neutral-400 font-mono">
                  ({stockNodes.length} equities)
                </span>
              </div>

              <button
                id="heatmap-back-btn"
                onClick={handleBackToAllSectors}
                className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 ml-1 px-2 py-1 rounded hover:bg-neutral-800/60 transition-all"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Drill Up</span>
              </button>
            </>
          )}
        </div>

        {/* Search / Filter Ticker input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            id="heatmap-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              selectedSector ? `Filter in ${selectedSector}...` : 'Search sectors or stocks...'
            }
            className="w-full pl-8 pr-7 py-1 text-xs bg-neutral-950/80 border border-neutral-800 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500/60 font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Sibling Sector Quick Selector when Drilled Down */}
      {selectedSector && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] scrollbar-thin scrollbar-thumb-neutral-800">
          <span className="text-neutral-500 font-mono text-[10px] uppercase whitespace-nowrap pl-0.5">
            Switch Sector:
          </span>
          {sectorNodes.map((s) => {
            const isCurrent = s.name === selectedSector;
            const isPos = s.changePercent >= 0;
            return (
              <button
                key={s.name}
                onClick={() => {
                  setSelectedSector(s.name);
                  setSearchQuery('');
                  setHoveredItem(null);
                }}
                className={`px-2 py-0.5 rounded-md font-mono whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                  isCurrent
                    ? 'bg-neutral-800 text-cyan-300 border-cyan-500/50 font-semibold shadow-sm'
                    : 'bg-neutral-950/60 text-neutral-400 border-neutral-800/80 hover:text-white hover:border-neutral-700'
                }`}
              >
                <span>{s.name.split('&')[0].trim()}</span>
                <span className={`text-[10px] ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isPos ? '+' : ''}
                  {s.changePercent.toFixed(1)}%
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main D3 Treemap Canvas Container */}
      <div
        ref={containerRef}
        id="d3-treemap-canvas-container"
        className="relative w-full rounded-xl bg-neutral-950/90 border border-neutral-800 overflow-hidden select-none"
        style={{ height: dimensions.height }}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-400 font-mono text-xs">
            <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
            <span>Calculating D3 squarified market treemap...</span>
          </div>
        ) : displayNodes.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-400 font-mono text-xs p-6 text-center">
            <Info className="w-6 h-6 text-neutral-600" />
            <span>No matching sectors or equities found for &quot;{searchQuery}&quot;</span>
            <button
              onClick={() => setSearchQuery('')}
              className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-sans mt-2"
            >
              Clear Filter
            </button>
          </div>
        ) : (
          treemapResult &&
          treemapResult.map((node) => {
            const width = Math.max(0, node.x1 - node.x0);
            const height = Math.max(0, node.y1 - node.y0);
            const data = node.data;

            if (data.id === 'root') return null;

            // Render Sector Tile (Level 0)
            if (data.type === 'sector') {
              const sec = data as SectorNode;
              const color = getPerformanceColor(sec.changePercent);
              const isPos = sec.changePercent >= 0;
              const isCompact = width < 120 || height < 80;
              const isMicro = width < 70 || height < 50;

              return (
                <div
                  key={sec.id}
                  id={`heatmap-sector-tile-${sec.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                  onClick={() => handleTileClick(sec)}
                  onMouseEnter={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    setHoveredItem({
                      item: sec,
                      x: e.clientX - (rect?.left || 0),
                      y: e.clientY - (rect?.top || 0),
                    });
                  }}
                  onMouseMove={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    setHoveredItem({
                      item: sec,
                      x: e.clientX - (rect?.left || 0),
                      y: e.clientY - (rect?.top || 0),
                    });
                  }}
                  onMouseLeave={() => setHoveredItem(null)}
                  style={{
                    left: `${node.x0}px`,
                    top: `${node.y0}px`,
                    width: `${width}px`,
                    height: `${height}px`,
                  }}
                  className={`absolute rounded-lg border ${color.border} ${color.bg} transition-all duration-200 cursor-pointer p-2 flex flex-col justify-between overflow-hidden shadow-sm hover:z-20 hover:scale-[1.01] hover:brightness-110 hover:shadow-lg group`}
                >
                  {/* Top Bar: Sector Name & Performance Badge */}
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0 flex-1">
                      <span className={`font-bold block truncate ${color.text} ${isCompact ? 'text-[11px]' : 'text-xs sm:text-sm'}`}>
                        {sec.name}
                      </span>
                      {!isMicro && (
                        <span className="text-[10px] text-neutral-300/80 font-mono block truncate">
                          {sec.stocksCount} equities &bull; ${(sec.marketCapTrillion).toFixed(1)}T
                        </span>
                      )}
                    </div>

                    <div
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold flex items-center gap-0.5 border shrink-0 ${color.badgeBg}`}
                    >
                      {isPos ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      <span>
                        {isPos ? '+' : ''}
                        {sec.changePercent.toFixed(2)}%
                      </span>
                    </div>
                  </div>

                  {/* Bottom Bar: Top Stock & Drilldown Hint */}
                  {!isCompact && (
                    <div className="flex items-end justify-between text-[10px] font-mono text-neutral-300 pt-1 border-t border-white/10 mt-1">
                      <div className="truncate">
                        <span className="text-neutral-400">Top: </span>
                        <span className="font-bold text-white">{sec.topStockSymbol}</span>
                        <span className="text-emerald-300 ml-1">+{sec.topStockChange.toFixed(1)}%</span>
                      </div>

                      <div className="flex items-center gap-0.5 text-cyan-300 font-sans text-[10px] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                        <span>Drill down</span>
                        <ChevronRight className="w-3 h-3" />
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            // Render Stock Tile (Level 1 Drill-Down)
            if (data.type === 'stock') {
              const stock = data as StockLeafNode;
              const color = getPerformanceColor(stock.changePercent);
              const isPos = stock.changePercent >= 0;
              const isCompact = width < 110 || height < 70;
              const isMicro = width < 60 || height < 40;

              return (
                <div
                  key={stock.id}
                  id={`heatmap-stock-tile-${stock.symbol.toLowerCase()}`}
                  onClick={() => handleTileClick(stock)}
                  onMouseEnter={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    setHoveredItem({
                      item: stock,
                      x: e.clientX - (rect?.left || 0),
                      y: e.clientY - (rect?.top || 0),
                    });
                  }}
                  onMouseMove={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    setHoveredItem({
                      item: stock,
                      x: e.clientX - (rect?.left || 0),
                      y: e.clientY - (rect?.top || 0),
                    });
                  }}
                  onMouseLeave={() => setHoveredItem(null)}
                  style={{
                    left: `${node.x0}px`,
                    top: `${node.y0}px`,
                    width: `${width}px`,
                    height: `${height}px`,
                  }}
                  className={`absolute rounded-lg border ${
                    stock.isCurrentStock
                      ? 'border-cyan-400 ring-2 ring-cyan-400/50 z-10'
                      : color.border
                  } ${color.bg} transition-all duration-200 cursor-pointer p-2 flex flex-col justify-between overflow-hidden shadow-sm hover:z-20 hover:scale-[1.015] hover:brightness-110 hover:shadow-xl group`}
                >
                  {/* Top Bar: Symbol & Active Pin */}
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className={`font-black tracking-wider ${color.text} ${isCompact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                          {stock.symbol}
                        </span>
                        {stock.isCurrentStock && (
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" title="Active in Workspace" />
                        )}
                      </div>
                      {!isMicro && (
                        <span className="text-[10px] text-neutral-300/80 truncate block font-medium">
                          {stock.name}
                        </span>
                      )}
                    </div>

                    <div
                      className={`px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono font-bold flex items-center gap-0.5 border shrink-0 ${color.badgeBg}`}
                    >
                      <span>
                        {isPos ? '+' : ''}
                        {(stock.changePercent ?? 0).toFixed(2)}%
                      </span>
                    </div>
                  </div>

                  {/* Middle / Bottom Content */}
                  {!isMicro && (
                    <div className="flex items-end justify-between text-[11px] font-mono text-neutral-200 pt-1 border-t border-white/10 mt-1">
                      <div className="font-bold text-white">
                        ₹{(stock.price ?? 0).toFixed(2)}
                      </div>

                      {!isCompact && stock.aiSignal && (
                        <div
                          className={`text-[9px] font-sans px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
                            stock.aiSignal.direction === 'BULLISH'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : stock.aiSignal.direction === 'BEARISH'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {stock.aiSignal.direction}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            return null;
          })
        )}

        {/* Floating Interactive Tooltip */}
        {hoveredItem && (
          <div
            id="heatmap-floating-tooltip"
            className="absolute z-50 pointer-events-none bg-neutral-950/95 border border-neutral-700/80 rounded-xl p-3 shadow-2xl text-xs backdrop-blur-md w-72 transition-transform duration-75"
            style={{
              left: Math.min(dimensions.width - 300, Math.max(10, hoveredItem.x + 14)),
              top: Math.min(dimensions.height - 180, Math.max(10, hoveredItem.y + 14)),
            }}
          >
            {hoveredItem.item.type === 'sector' ? (
              // Sector Tooltip
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-1.5">
                  <div className="font-bold text-white text-sm truncate">
                    {hoveredItem.item.name}
                  </div>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    {hoveredItem.item.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">1D Return</span>
                    <span
                      className={`font-bold ${
                        hoveredItem.item.change1D >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredItem.item.change1D >= 0 ? '+' : ''}
                      {hoveredItem.item.change1D.toFixed(2)}%
                    </span>
                  </div>

                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">1W Return</span>
                    <span
                      className={`font-bold ${
                        hoveredItem.item.change1W >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredItem.item.change1W >= 0 ? '+' : ''}
                      {hoveredItem.item.change1W.toFixed(2)}%
                    </span>
                  </div>

                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">1M Return</span>
                    <span
                      className={`font-bold ${
                        hoveredItem.item.change1M >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredItem.item.change1M >= 0 ? '+' : ''}
                      {hoveredItem.item.change1M.toFixed(2)}%
                    </span>
                  </div>

                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">1Y Return</span>
                    <span
                      className={`font-bold ${
                        hoveredItem.item.change1Y >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {hoveredItem.item.change1Y >= 0 ? '+' : ''}
                      {hoveredItem.item.change1Y.toFixed(2)}%
                    </span>
                  </div>
                </div>

                <div className="pt-1 text-[11px] border-t border-neutral-800/80 flex items-center justify-between text-neutral-300">
                  <span>Sector Market Cap:</span>
                  <span className="font-mono font-bold text-white">
                    ${(hoveredItem.item.marketCapTrillion).toFixed(1)} Trillion
                  </span>
                </div>

                <div className="text-[10px] text-cyan-400 font-mono text-center pt-1 bg-cyan-950/30 rounded py-1 border border-cyan-500/20">
                  Click sector tile to drill down into equities &rarr;
                </div>
              </div>
            ) : (
              // Stock Tooltip
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-1.5">
                  <div>
                    <span className="font-black text-white text-sm">
                      {hoveredItem.item.symbol}
                    </span>
                    <span className="text-neutral-400 text-[11px] ml-1.5">
                      {hoveredItem.item.name}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold text-xs ${
                      hoveredItem.item.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {hoveredItem.item.changePercent >= 0 ? '+' : ''}
                    {(hoveredItem.item.changePercent ?? 0).toFixed(2)}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">Live Price</span>
                    <span className="font-bold text-white">
                      ₹{(hoveredItem.item.price ?? 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">Market Cap</span>
                    <span className="font-bold text-white">
                      ₹{((hoveredItem.item.marketCap ?? 0) / 1e9).toFixed(1)}B
                    </span>
                  </div>

                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">Volume</span>
                    <span className="font-bold text-white">
                      {((hoveredItem.item.volume ?? 0) / 1e6).toFixed(1)}M
                    </span>
                  </div>

                  <div className="bg-neutral-900/80 p-1.5 rounded-lg border border-neutral-800">
                    <span className="text-neutral-400 block text-[10px]">YTD Trend</span>
                    <span
                      className={`font-bold ${
                        hoveredItem.item.ytdChangePercent >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {hoveredItem.item.ytdChangePercent >= 0 ? '+' : ''}
                      {(hoveredItem.item.ytdChangePercent ?? 0).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {hoveredItem.item.aiSignal && (
                  <div className="p-1.5 rounded-lg bg-cyan-950/30 border border-cyan-500/20 flex items-center justify-between text-[11px]">
                    <span className="text-neutral-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      AI Intelligence:
                    </span>
                    <span className="font-bold text-cyan-300">
                      {hoveredItem.item.aiSignal.direction} (Score: {hoveredItem.item.aiSignal.score})
                    </span>
                  </div>
                )}

                <div className="text-[10px] text-cyan-400 font-mono text-center pt-0.5">
                  Click to focus workspace chart & model predictions on {hoveredItem.item.symbol}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Institutional Legend & Summary Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-t border-neutral-800/80 pt-3">
        {/* Color Scale Legend */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-neutral-400 font-mono mr-1">Return Skew:</span>
          <div className="flex items-center gap-0.5 font-mono text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-rose-700 text-rose-100">&le; -3%</span>
            <span className="px-1.5 py-0.5 rounded bg-rose-900/90 text-rose-200">-1.5%</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">0%</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-900/90 text-emerald-200">+1.5%</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-emerald-100">&ge; +3%</span>
          </div>
        </div>

        {/* Quick Sector Stats */}
        <div className="flex items-center gap-3 text-[11px] text-neutral-400 font-mono">
          <div className="flex items-center gap-1">
            <span className="text-neutral-500">Sectors:</span>
            <span className="text-white font-bold">{sectors.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-neutral-500">Securities:</span>
            <span className="text-white font-bold">{catalogStocks.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-neutral-500">Layout:</span>
            <span className="text-cyan-400 font-bold">Squarified 1.33</span>
          </div>
        </div>
      </div>
    </div>
  );
};
