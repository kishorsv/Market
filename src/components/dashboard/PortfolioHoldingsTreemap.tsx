import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { useApp } from '../../context/AppContext';
import { StrategyTag, OrderSide } from '../../types/stock';
import {
  TrendingUp,
  TrendingDown,
  Layers,
  Sparkles,
  Maximize2,
  Minimize2,
  Zap,
  ExternalLink,
  Filter,
  DollarSign,
  PieChart,
  BarChart2,
  RefreshCw,
  Search,
  X,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  SlidersHorizontal,
  ChevronRight,
  Briefcase,
  ShieldAlert,
  Percent,
  Download,
  Info,
} from 'lucide-react';

export type PortfolioSizingMode = 'marketValue' | 'costBasis' | 'shares';
export type PortfolioColorMetric = 'unrealizedPnlPct' | 'todayChangePct' | 'unrealizedPnlDollar';
export type PortfolioGroupingMode = 'flat' | 'sector' | 'strategy';
export type PortfolioFilterMode = 'all' | 'gainers' | 'losers';

export interface PortfolioTreemapProps {
  className?: string;
  onSelectStock?: (symbol: string) => void;
  showControls?: boolean;
  showSummaryBar?: boolean;
  height?: number | string;
  isEmbedded?: boolean;
}

// Holding Leaf enriched with live metrics
export interface HoldingLeaf {
  id: string;
  symbol: string;
  name: string;
  shares: number;
  averageEntryPrice: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnl: number;
  unrealizedPnlPercent: number;
  todayChange: number;
  todayChangePercent: number;
  portfolioWeight: number;
  strategyTag: StrategyTag;
  sector: string;
  openedAt?: string;
  stopLossPrice?: number;
  takeProfitPrice?: number;
  notes?: string;
  value: number; // Sizing value fed to D3
  metricValue: number; // Value fed to color-scale
}

interface TreeNodeData {
  name: string;
  isGroup?: boolean;
  groupType?: 'sector' | 'strategy';
  groupName?: string;
  children?: TreeNodeData[];
  holding?: HoldingLeaf;
  value?: number;
}

// Sector dictionary mapping for common tickers
const SECTOR_MAP: Record<string, string> = {
  NVDA: 'Technology / AI Hardware',
  AAPL: 'Technology / Consumer Devices',
  MSFT: 'Technology / Enterprise Cloud',
  AMZN: 'Consumer Cyclical / Cloud',
  GOOGL: 'Communication Services / AI',
  TSLA: 'Consumer Cyclical / EV & Autonomy',
  META: 'Communication Services / Social AI',
  AMD: 'Technology / Semiconductors',
  INTC: 'Technology / Semiconductors',
  NFLX: 'Communication Services / Media',
  CRM: 'Technology / Enterprise Software',
  ORCL: 'Technology / Database Cloud',
  JPM: 'Financials / Banking',
  V: 'Financials / Payment Processing',
  MA: 'Financials / Payment Processing',
  LLY: 'Healthcare / Pharmaceuticals',
  JNJ: 'Healthcare / Diversified',
  UNH: 'Healthcare / Managed Care',
  XOM: 'Energy / Oil & Gas',
  CVX: 'Energy / Oil & Gas',
  COST: 'Consumer Defensive / Retail',
  WMT: 'Consumer Defensive / Retail',
  PLTR: 'Technology / AI Enterprise',
  COIN: 'Financials / Digital Assets',
  SNOW: 'Technology / Data Cloud',
  AVGO: 'Technology / Semiconductors',
  QCOM: 'Technology / Mobile Chips',
  ADBE: 'Technology / Creative Software',
  DIS: 'Communication Services / Entertainment',
  BA: 'Industrials / Aerospace',
};

const getSectorForSymbol = (symbol: string): string => {
  return SECTOR_MAP[symbol.toUpperCase()] || 'Diversified Equities';
};

export const PortfolioHoldingsTreemap: React.FC<PortfolioTreemapProps> = ({
  className = '',
  onSelectStock,
  showControls = true,
  showSummaryBar = true,
  height = 540,
  isEmbedded = false,
}) => {
  const {
    paperPortfolio,
    livePrices,
    selectedSymbol,
    setSelectedSymbol,
    openTradeModal,
    seedSamplePortfolio,
    isDayTrader,
  } = useApp();

  // Controls state
  const [sizingMode, setSizingMode] = useState<PortfolioSizingMode>('marketValue');
  const [colorMetric, setColorMetric] = useState<PortfolioColorMetric>('unrealizedPnlPct');
  const [groupingMode, setGroupingMode] = useState<PortfolioGroupingMode>('flat');
  const [filterMode, setFilterMode] = useState<PortfolioFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredHolding, setHoveredHolding] = useState<{
    holding: HoldingLeaf;
    x: number;
    y: number;
  } | null>(null);

  // Container dimensions via ResizeObserver
  const containerRef = useRef<HTMLDivElement>(null);
  const treemapCanvasRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });

  useEffect(() => {
    const el = treemapCanvasRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height: h } = entry.contentRect;
        if (width > 0 && h > 0) {
          setDimensions({
            width: Math.floor(width),
            height: Math.floor(h),
          });
        }
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Compute enriched holdings with live prices and valuations
  const { enrichedHoldings, portfolioStats } = useMemo(() => {
    const rawPositions = paperPortfolio?.positions || [];
    let totalMarketValue = 0;
    let totalCostBasis = 0;
    let totalTodayChange = 0;

    // First pass: aggregate total market value for weight calculations
    const interim = rawPositions.map((pos) => {
      const live = livePrices[pos.symbol];
      const curPrice = live?.price ?? pos.averageEntryPrice;
      const mktVal = (pos.shares || 0) * curPrice;
      const cost = pos.totalCost || 0;
      const unrlPnl = mktVal - cost;
      const unrlPnlPct = cost > 0 ? (unrlPnl / cost) * 100 : 0;
      const dayChg = live ? (pos.shares || 0) * (live.change || 0) : 0;
      const dayChgPct = live?.changePercent || 0;

      totalMarketValue += mktVal;
      totalCostBasis += cost;
      totalTodayChange += dayChg;

      return {
        id: pos.id,
        symbol: pos.symbol,
        name: pos.stockName || pos.symbol,
        shares: pos.shares,
        averageEntryPrice: pos.averageEntryPrice,
        currentPrice: curPrice,
        marketValue: mktVal,
        costBasis: cost,
        unrealizedPnl: unrlPnl,
        unrealizedPnlPercent: unrlPnlPct,
        todayChange: dayChg,
        todayChangePercent: dayChgPct,
        strategyTag: pos.strategyTag,
        sector: getSectorForSymbol(pos.symbol),
        openedAt: pos.openedAt,
        stopLossPrice: pos.stopLossPrice,
        takeProfitPrice: pos.takeProfitPrice,
        notes: pos.notes,
      };
    });

    // Second pass: compute portfolio weights and selected sizing value
    const holdings: HoldingLeaf[] = interim.map((h) => {
      const weight = totalMarketValue > 0 ? (h.marketValue / totalMarketValue) * 100 : 0;
      
      // Sizing value based on active mode (market value is primary & default)
      let sizeVal = Math.max(h.marketValue, 1);
      if (sizingMode === 'costBasis') {
        sizeVal = Math.max(h.costBasis, 1);
      } else if (sizingMode === 'shares') {
        sizeVal = Math.max(h.shares, 1);
      }

      // Color metric value
      let metricVal = h.unrealizedPnlPercent;
      if (colorMetric === 'todayChangePct') {
        metricVal = h.todayChangePercent;
      } else if (colorMetric === 'unrealizedPnlDollar') {
        metricVal = h.unrealizedPnl;
      }

      return {
        ...h,
        portfolioWeight: weight,
        value: sizeVal,
        metricValue: metricVal,
      };
    });

    const netPnl = totalMarketValue - totalCostBasis;
    const netPnlPercent = totalCostBasis > 0 ? (netPnl / totalCostBasis) * 100 : 0;
    const cash = paperPortfolio?.cashBalance ?? 0;
    const totalEquity = totalMarketValue + cash;

    // Identify best and worst performers
    let best = holdings.length > 0 ? holdings[0] : null;
    let worst = holdings.length > 0 ? holdings[0] : null;
    let gainersCount = 0;
    let losersCount = 0;

    for (const h of holdings) {
      if (h.unrealizedPnl >= 0) gainersCount++;
      else losersCount++;

      if (!best || h.unrealizedPnlPercent > best.unrealizedPnlPercent) {
        best = h;
      }
      if (!worst || h.unrealizedPnlPercent < worst.unrealizedPnlPercent) {
        worst = h;
      }
    }

    return {
      enrichedHoldings: holdings,
      portfolioStats: {
        totalMarketValue,
        totalCostBasis,
        netPnl,
        netPnlPercent,
        totalTodayChange,
        cashBalance: cash,
        totalEquity,
        equitiesPercent: totalEquity > 0 ? (totalMarketValue / totalEquity) * 100 : 0,
        cashPercent: totalEquity > 0 ? (cash / totalEquity) * 100 : 0,
        holdingsCount: holdings.length,
        gainersCount,
        losersCount,
        bestPerformer: best,
        worstPerformer: worst,
      },
    };
  }, [paperPortfolio, livePrices, sizingMode, colorMetric]);

  // Filter holdings based on search and gainers/losers filters
  const filteredHoldings = useMemo(() => {
    return enrichedHoldings.filter((h) => {
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchSymbol = h.symbol.toLowerCase().includes(query);
        const matchName = h.name.toLowerCase().includes(query);
        const matchSector = h.sector.toLowerCase().includes(query);
        const matchStrategy = h.strategyTag.toLowerCase().includes(query);
        if (!matchSymbol && !matchName && !matchSector && !matchStrategy) {
          return false;
        }
      }

      // Gainers / Losers filter
      if (filterMode === 'gainers') {
        const isPositive = colorMetric === 'todayChangePct' ? h.todayChangePercent >= 0 : h.unrealizedPnl >= 0;
        if (!isPositive) return false;
      } else if (filterMode === 'losers') {
        const isNegative = colorMetric === 'todayChangePct' ? h.todayChangePercent < 0 : h.unrealizedPnl < 0;
        if (!isNegative) return false;
      }

      return true;
    });
  }, [enrichedHoldings, searchQuery, filterMode, colorMetric]);

  // Color generator based on performance metrics (Green / Red Chromatic Ramp)
  const getColorStyle = useCallback(
    (metricVal: number, metricType: PortfolioColorMetric = colorMetric) => {
      const isPercent = metricType === 'unrealizedPnlPct' || metricType === 'todayChangePct';

      // Normalized thresholds
      let highGain = 12.0;
      let midGain = 5.0;
      let lowGain = 1.0;
      let slightGain = 0.05;

      let slightLoss = -0.05;
      let lowLoss = -1.0;
      let midLoss = -5.0;
      let highLoss = -12.0;

      if (metricType === 'todayChangePct') {
        highGain = 4.0;
        midGain = 2.0;
        lowGain = 0.5;
        slightGain = 0.05;

        slightLoss = -0.05;
        lowLoss = -0.5;
        midLoss = -2.0;
        highLoss = -4.0;
      } else if (metricType === 'unrealizedPnlDollar') {
        highGain = 2000;
        midGain = 800;
        lowGain = 150;
        slightGain = 10;

        slightLoss = -10;
        lowLoss = -150;
        midLoss = -800;
        highLoss = -2000;
      }

      if (isDayTrader) {
        // High-contrast Day-Trader light mode colors
        if (metricVal >= highGain) {
          return {
            bg: 'bg-emerald-600',
            hex: '#059669',
            text: 'text-white',
            badgeBg: 'bg-emerald-700/80',
            badgeText: 'text-emerald-100',
            border: 'border-emerald-700',
            label: 'Exceptional Gain',
          };
        }
        if (metricVal >= midGain) {
          return {
            bg: 'bg-emerald-500',
            hex: '#10b981',
            text: 'text-white',
            badgeBg: 'bg-emerald-600/80',
            badgeText: 'text-emerald-100',
            border: 'border-emerald-600',
            label: 'Strong Gain',
          };
        }
        if (metricVal >= lowGain) {
          return {
            bg: 'bg-emerald-400',
            hex: '#34d399',
            text: 'text-slate-950',
            badgeBg: 'bg-emerald-500/80',
            badgeText: 'text-slate-900',
            border: 'border-emerald-500',
            label: 'Moderate Gain',
          };
        }
        if (metricVal >= slightGain) {
          return {
            bg: 'bg-emerald-300',
            hex: '#6ee7b7',
            text: 'text-slate-950',
            badgeBg: 'bg-emerald-400/80',
            badgeText: 'text-slate-900',
            border: 'border-emerald-400',
            label: 'Slight Gain',
          };
        }

        // Losses
        if (metricVal <= highLoss) {
          return {
            bg: 'bg-rose-700',
            hex: '#be123c',
            text: 'text-white',
            badgeBg: 'bg-rose-800/80',
            badgeText: 'text-rose-100',
            border: 'border-rose-800',
            label: 'Severe Loss',
          };
        }
        if (metricVal <= midLoss) {
          return {
            bg: 'bg-rose-600',
            hex: '#e11d48',
            text: 'text-white',
            badgeBg: 'bg-rose-700/80',
            badgeText: 'text-rose-100',
            border: 'border-rose-700',
            label: 'Heavy Loss',
          };
        }
        if (metricVal <= lowLoss) {
          return {
            bg: 'bg-rose-400',
            hex: '#fb7185',
            text: 'text-slate-950',
            badgeBg: 'bg-rose-500/80',
            badgeText: 'text-slate-900',
            border: 'border-rose-500',
            label: 'Moderate Loss',
          };
        }
        if (metricVal <= slightLoss) {
          return {
            bg: 'bg-rose-300',
            hex: '#fda4af',
            text: 'text-slate-950',
            badgeBg: 'bg-rose-400/80',
            badgeText: 'text-slate-900',
            border: 'border-rose-400',
            label: 'Slight Loss',
          };
        }

        // Flat
        return {
          bg: 'bg-slate-200',
          hex: '#e2e8f0',
          text: 'text-slate-800',
          badgeBg: 'bg-slate-300',
          badgeText: 'text-slate-800',
          border: 'border-slate-300',
          label: 'Neutral Flat',
        };
      }

      // Default Deep-Space institutional low-light theme
      if (metricVal >= highGain) {
        return {
          bg: 'bg-emerald-600',
          hex: '#059669',
          text: 'text-white',
          badgeBg: 'bg-emerald-950/80',
          badgeText: 'text-emerald-300',
          border: 'border-emerald-500/60',
          label: 'Exceptional Gain',
        };
      }
      if (metricVal >= midGain) {
        return {
          bg: 'bg-emerald-700',
          hex: '#047857',
          text: 'text-emerald-50',
          badgeBg: 'bg-emerald-950/80',
          badgeText: 'text-emerald-300',
          border: 'border-emerald-600/50',
          label: 'Strong Gain',
        };
      }
      if (metricVal >= lowGain) {
        return {
          bg: 'bg-emerald-800/90',
          hex: '#065f46',
          text: 'text-emerald-100',
          badgeBg: 'bg-emerald-950/80',
          badgeText: 'text-emerald-400',
          border: 'border-emerald-700/50',
          label: 'Moderate Gain',
        };
      }
      if (metricVal >= slightGain) {
        return {
          bg: 'bg-emerald-900/80',
          hex: '#064e3b',
          text: 'text-emerald-200',
          badgeBg: 'bg-emerald-950/90',
          badgeText: 'text-emerald-400',
          border: 'border-emerald-800/60',
          label: 'Slight Gain',
        };
      }

      // Losses
      if (metricVal <= highLoss) {
        return {
          bg: 'bg-rose-600',
          hex: '#e11d48',
          text: 'text-white',
          badgeBg: 'bg-rose-950/80',
          badgeText: 'text-rose-300',
          border: 'border-rose-500/60',
          label: 'Severe Loss',
        };
      }
      if (metricVal <= midLoss) {
        return {
          bg: 'bg-rose-700',
          hex: '#be123c',
          text: 'text-rose-50',
          badgeBg: 'bg-rose-950/80',
          badgeText: 'text-rose-300',
          border: 'border-rose-600/50',
          label: 'Heavy Loss',
        };
      }
      if (metricVal <= lowLoss) {
        return {
          bg: 'bg-rose-800/90',
          hex: '#9f1239',
          text: 'text-rose-100',
          badgeBg: 'bg-rose-950/80',
          badgeText: 'text-rose-400',
          border: 'border-rose-700/50',
          label: 'Moderate Loss',
        };
      }
      if (metricVal <= slightLoss) {
        return {
          bg: 'bg-rose-900/80',
          hex: '#881337',
          text: 'text-rose-200',
          badgeBg: 'bg-rose-950/90',
          badgeText: 'text-rose-400',
          border: 'border-rose-800/60',
          label: 'Slight Loss',
        };
      }

      // Neutral Flat (0%)
      return {
        bg: 'bg-neutral-800/90',
        hex: '#262626',
        text: 'text-neutral-300',
        badgeBg: 'bg-neutral-900',
        badgeText: 'text-neutral-400',
        border: 'border-neutral-700/50',
        label: 'Neutral Flat',
      };
    },
    [colorMetric, isDayTrader]
  );

  // Compute D3 Treemap Squarified Layout
  const treemapLayout = useMemo(() => {
    if (filteredHoldings.length === 0 || dimensions.width <= 0 || dimensions.height <= 0) {
      return null;
    }

    // Prepare Hierarchy
    let hierarchyRootData: TreeNodeData;

    if (groupingMode === 'sector') {
      const sectorGroups = new Map<string, HoldingLeaf[]>();
      for (const h of filteredHoldings) {
        const sec = h.sector;
        if (!sectorGroups.has(sec)) sectorGroups.set(sec, []);
        sectorGroups.get(sec)!.push(h);
      }

      const children: TreeNodeData[] = Array.from(sectorGroups.entries()).map(
        ([secName, holdings]) => ({
          name: secName,
          isGroup: true,
          groupType: 'sector',
          groupName: secName,
          children: holdings.map((h) => ({
            name: h.symbol,
            holding: h,
            value: h.value,
          })),
        })
      );

      hierarchyRootData = {
        name: 'Portfolio',
        children,
      };
    } else if (groupingMode === 'strategy') {
      const stratGroups = new Map<string, HoldingLeaf[]>();
      for (const h of filteredHoldings) {
        const strat = h.strategyTag;
        if (!stratGroups.has(strat)) stratGroups.set(strat, []);
        stratGroups.get(strat)!.push(h);
      }

      const children: TreeNodeData[] = Array.from(stratGroups.entries()).map(
        ([stratName, holdings]) => ({
          name: stratName,
          isGroup: true,
          groupType: 'strategy',
          groupName: stratName,
          children: holdings.map((h) => ({
            name: h.symbol,
            holding: h,
            value: h.value,
          })),
        })
      );

      hierarchyRootData = {
        name: 'Portfolio',
        children,
      };
    } else {
      // Flat list of holdings
      hierarchyRootData = {
        name: 'Portfolio',
        children: filteredHoldings.map((h) => ({
          name: h.symbol,
          holding: h,
          value: h.value,
        })),
      };
    }

    const root = d3
      .hierarchy<TreeNodeData>(hierarchyRootData)
      .sum((d) => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    const treemapGenerator = d3
      .treemap<TreeNodeData>()
      .size([dimensions.width, dimensions.height])
      .paddingOuter(groupingMode !== 'flat' ? 6 : 2)
      .paddingTop(groupingMode !== 'flat' ? 26 : 2)
      .paddingInner(3)
      .round(true)
      .tile(d3.treemapSquarify.ratio(1.33));

    treemapGenerator(root);

    return root;
  }, [filteredHoldings, dimensions, groupingMode]);

  // Handle tile click
  const handleTileClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    if (onSelectStock) {
      onSelectStock(symbol);
    }
  };

  // Export Treemap as PNG Image using canvas
  const handleExportPNG = async () => {
    if (!treemapCanvasRef.current) return;
    try {
      const canvas = document.createElement('canvas');
      const scale = 2; // HiDPI
      canvas.width = dimensions.width * scale;
      canvas.height = dimensions.height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(scale, scale);

      // Background fill
      ctx.fillStyle = isDayTrader ? '#ffffff' : '#0a0a0a';
      ctx.fillRect(0, 0, dimensions.width, dimensions.height);

      // Title & watermark
      ctx.fillStyle = isDayTrader ? '#0f172a' : '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(
        `NEXORA PORTFOLIO TREEMAP • Equity: $${portfolioStats.totalMarketValue.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${portfolioStats.netPnlPercent >= 0 ? '+' : ''}${portfolioStats.netPnlPercent.toFixed(2)}%)`,
        14,
        22
      );

      // Render leaves
      if (treemapLayout) {
        const leaves = treemapLayout.leaves();
        for (const leaf of leaves) {
          const x0 = leaf.x0;
          const y0 = leaf.y0;
          const w = leaf.x1 - leaf.x0;
          const h = leaf.y1 - leaf.y0;
          if (w <= 2 || h <= 2) continue;

          const holding = leaf.data.holding;
          if (!holding) continue;

          const colors = getColorStyle(holding.metricValue);

          // Fill cell
          ctx.fillStyle = colors.hex;
          ctx.fillRect(x0, y0, w, h);

          // Border stroke
          ctx.strokeStyle = isDayTrader ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x0, y0, w, h);

          // Render text if cell is large enough
          if (w > 40 && h > 28) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(holding.symbol, x0 + 6, y0 + 16);

            if (h > 46) {
              const sign = holding.unrealizedPnlPercent >= 0 ? '+' : '';
              ctx.font = '10px system-ui, sans-serif';
              ctx.fillText(`${sign}${holding.unrealizedPnlPercent.toFixed(1)}%`, x0 + 6, y0 + 32);
            }
            if (h > 64 && w > 80) {
              ctx.font = '10px monospace';
              ctx.fillStyle = 'rgba(255,255,255,0.85)';
              ctx.fillText(`$${holding.marketValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, x0 + 6, y0 + 46);
            }
          }
        }
      }

      // Download
      const link = document.createElement('a');
      link.download = `Nexora_Portfolio_Treemap_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      console.error('Failed to export treemap snapshot:', e);
    }
  };

  return (
    <div
      ref={containerRef}
      id="portfolio-holdings-treemap-container"
      className={`relative rounded-xl border transition-all ${
        isDayTrader
          ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
          : 'bg-neutral-900/90 border-neutral-800 text-neutral-100 shadow-xl'
      } ${isFullscreen ? 'fixed inset-0 z-50 rounded-none p-6 overflow-y-auto' : 'p-4 sm:p-5'} ${className}`}
    >
      {/* 1. Header & Summary Metrics Bar */}
      <div className="flex flex-col gap-3 pb-3 border-b border-neutral-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-1.5">
                  <span>Portfolio Holdings Treemap</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    D3.JS SQUARIFIED
                  </span>
                </h3>
              </div>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Sized by <strong className="text-neutral-200">{sizingMode === 'marketValue' ? 'Market Value ($)' : sizingMode === 'costBasis' ? 'Cost Basis ($)' : 'Shares Owned'}</strong> • Color-coded by{' '}
                <strong className="text-neutral-200">
                  {colorMetric === 'unrealizedPnlPct'
                    ? 'Total Unrealized Return (%)'
                    : colorMetric === 'todayChangePct'
                    ? "Today's Daily Change (%)"
                    : 'Dollar Gain/Loss ($)'}
                </strong>
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-1.5">
            {/* Seed Sample Portfolio Button (convenient if 0 or few positions) */}
            {enrichedHoldings.length < 4 && (
              <button
                id="treemap-seed-sample-portfolio-btn"
                onClick={seedSamplePortfolio}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 border border-blue-500/30 flex items-center gap-1.5 transition-colors shadow-sm"
                title="Populate 8 diversified holdings across Tech, AI, Cloud, and Consumer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Load Sample Holdings</span>
                <span className="sm:hidden">Sample</span>
              </button>
            )}

            {/* Quick Paper Trade / Buy Button */}
            <button
              id="treemap-quick-trade-btn"
              onClick={() => openTradeModal(selectedSymbol || 'NVDA', 'BUY')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 transition-colors shadow-sm shadow-blue-600/20"
              title="Open Trade Order Ticket"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Paper Trade</span>
            </button>

            {/* Export PNG */}
            <button
              id="treemap-export-png-btn"
              onClick={handleExportPNG}
              className="p-1.5 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors"
              title="Export Treemap as High-Res PNG Image"
            >
              <Download className="w-4 h-4" />
            </button>

            {/* Maximize / Minimize */}
            <button
              id="treemap-toggle-fullscreen-btn"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Maximize Treemap Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 2. Portfolio Aggregate KPI Strip */}
        {showSummaryBar && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 pt-1 font-mono">
            {/* Equities Market Value */}
            <div className={`p-2 rounded-lg border ${isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/60 border-neutral-800/80'}`}>
              <div className="text-[10px] uppercase font-sans text-neutral-400 tracking-wider">Equities Value</div>
              <div className="text-xs sm:text-sm font-black text-white mt-0.5">
                ${portfolioStats.totalMarketValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-neutral-400 font-sans mt-0.5">
                {portfolioStats.equitiesPercent.toFixed(1)}% of total equity
              </div>
            </div>

            {/* Unrealized Return P&L */}
            <div className={`p-2 rounded-lg border ${isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/60 border-neutral-800/80'}`}>
              <div className="text-[10px] uppercase font-sans text-neutral-400 tracking-wider">Unrealized P&L</div>
              <div className={`text-xs sm:text-sm font-black flex items-center gap-1 mt-0.5 ${portfolioStats.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {portfolioStats.netPnl >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                <span>
                  {portfolioStats.netPnl >= 0 ? '+' : ''}${Math.abs(portfolioStats.netPnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className={`text-[10px] font-sans mt-0.5 ${portfolioStats.netPnlPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {portfolioStats.netPnlPercent >= 0 ? '+' : ''}{portfolioStats.netPnlPercent.toFixed(2)}% return
              </div>
            </div>

            {/* Cost Basis */}
            <div className={`p-2 rounded-lg border ${isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/60 border-neutral-800/80'}`}>
              <div className="text-[10px] uppercase font-sans text-neutral-400 tracking-wider">Total Cost Basis</div>
              <div className="text-xs sm:text-sm font-bold text-neutral-200 mt-0.5">
                ${portfolioStats.totalCostBasis.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-neutral-400 font-sans mt-0.5">
                Across {portfolioStats.holdingsCount} positions
              </div>
            </div>

            {/* Cash Available */}
            <div className={`p-2 rounded-lg border ${isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/60 border-neutral-800/80'}`}>
              <div className="text-[10px] uppercase font-sans text-neutral-400 tracking-wider">Buying Power</div>
              <div className="text-xs sm:text-sm font-bold text-neutral-200 mt-0.5">
                ${portfolioStats.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-neutral-400 font-sans mt-0.5">
                {portfolioStats.cashPercent.toFixed(1)}% cash reserve
              </div>
            </div>

            {/* Best Performer */}
            <div className={`p-2 rounded-lg border ${isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/60 border-neutral-800/80'}`}>
              <div className="text-[10px] uppercase font-sans text-neutral-400 tracking-wider">Top Asset</div>
              {portfolioStats.bestPerformer ? (
                <>
                  <div className="text-xs sm:text-sm font-black text-emerald-400 mt-0.5 truncate">
                    {portfolioStats.bestPerformer.symbol} (+{portfolioStats.bestPerformer.unrealizedPnlPercent.toFixed(1)}%)
                  </div>
                  <div className="text-[10px] text-neutral-400 font-sans mt-0.5 truncate">
                    +${portfolioStats.bestPerformer.unrealizedPnl.toFixed(0)} gain
                  </div>
                </>
              ) : (
                <div className="text-xs text-neutral-500 mt-0.5">None</div>
              )}
            </div>

            {/* Worst Performer */}
            <div className={`p-2 rounded-lg border ${isDayTrader ? 'bg-slate-50 border-slate-200' : 'bg-neutral-950/60 border-neutral-800/80'}`}>
              <div className="text-[10px] uppercase font-sans text-neutral-400 tracking-wider">Laggard Asset</div>
              {portfolioStats.worstPerformer ? (
                <>
                  <div className={`text-xs sm:text-sm font-black mt-0.5 truncate ${portfolioStats.worstPerformer.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {portfolioStats.worstPerformer.symbol} ({portfolioStats.worstPerformer.unrealizedPnlPercent >= 0 ? '+' : ''}{portfolioStats.worstPerformer.unrealizedPnlPercent.toFixed(1)}%)
                  </div>
                  <div className="text-[10px] text-neutral-400 font-sans mt-0.5 truncate">
                    ${portfolioStats.worstPerformer.unrealizedPnl.toFixed(0)} P&L
                  </div>
                </>
              ) : (
                <div className="text-xs text-neutral-500 mt-0.5">None</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Interactive Filter & Configuration Toolbar */}
      {showControls && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 py-3 border-b border-neutral-800/70 text-xs">
          {/* Left Controls: Sizing & Performance Metrics */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Sizing Mode Pill Segment */}
            <div className="flex items-center rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 shadow-inner">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider px-2 py-1">
                Size:
              </span>
              <button
                id="treemap-size-market-value-btn"
                onClick={() => setSizingMode('marketValue')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  sizingMode === 'marketValue'
                    ? 'bg-blue-600 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Tile area represents current Market Value ($)"
              >
                Market Value
              </button>
              <button
                id="treemap-size-cost-basis-btn"
                onClick={() => setSizingMode('costBasis')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  sizingMode === 'costBasis'
                    ? 'bg-blue-600 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Tile area represents initial Cost Basis ($)"
              >
                Cost Basis
              </button>
              <button
                id="treemap-size-shares-btn"
                onClick={() => setSizingMode('shares')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  sizingMode === 'shares'
                    ? 'bg-blue-600 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Tile area represents Number of Shares"
              >
                Shares
              </button>
            </div>

            {/* Performance Color Metric Pill Segment */}
            <div className="flex items-center rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 shadow-inner">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider px-2 py-1">
                Color:
              </span>
              <button
                id="treemap-color-total-return-btn"
                onClick={() => setColorMetric('unrealizedPnlPct')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  colorMetric === 'unrealizedPnlPct'
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Color-coded by Total Unrealized Return % (since trade open)"
              >
                Total Return %
              </button>
              <button
                id="treemap-color-today-change-btn"
                onClick={() => setColorMetric('todayChangePct')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  colorMetric === 'todayChangePct'
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Color-coded by Today's Intraday Return %"
              >
                Today's %
              </button>
              <button
                id="treemap-color-dollar-pnl-btn"
                onClick={() => setColorMetric('unrealizedPnlDollar')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  colorMetric === 'unrealizedPnlDollar'
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Color-coded by Dollar Profit/Loss ($)"
              >
                Dollar P&L ($)
              </button>
            </div>

            {/* Grouping Hierarchy Selector */}
            <div className="flex items-center rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 shadow-inner">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider px-2 py-1">
                Group:
              </span>
              <button
                id="treemap-group-flat-btn"
                onClick={() => setGroupingMode('flat')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  groupingMode === 'flat'
                    ? 'bg-neutral-800 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Flat squarified layout"
              >
                Flat
              </button>
              <button
                id="treemap-group-sector-btn"
                onClick={() => setGroupingMode('sector')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  groupingMode === 'sector'
                    ? 'bg-neutral-800 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Grouped by Industrial Sector"
              >
                Sector
              </button>
              <button
                id="treemap-group-strategy-btn"
                onClick={() => setGroupingMode('strategy')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  groupingMode === 'strategy'
                    ? 'bg-neutral-800 text-white shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
                title="Grouped by Strategy Tag"
              >
                Strategy
              </button>
            </div>
          </div>

          {/* Right Controls: Filter & Search */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            {/* Filter Pills */}
            <div className="flex items-center gap-1">
              <button
                id="treemap-filter-all-btn"
                onClick={() => setFilterMode('all')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  filterMode === 'all'
                    ? 'bg-neutral-800 border-neutral-700 text-white font-bold'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200'
                }`}
              >
                All ({enrichedHoldings.length})
              </button>
              <button
                id="treemap-filter-gainers-btn"
                onClick={() => setFilterMode('gainers')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors flex items-center gap-1 ${
                  filterMode === 'gainers'
                    ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 font-bold'
                    : 'border-transparent text-emerald-400/70 hover:text-emerald-300'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                Gainers ({portfolioStats.gainersCount})
              </button>
              <button
                id="treemap-filter-losers-btn"
                onClick={() => setFilterMode('losers')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors flex items-center gap-1 ${
                  filterMode === 'losers'
                    ? 'bg-rose-950/80 border-rose-500/60 text-rose-300 font-bold'
                    : 'border-transparent text-rose-400/70 hover:text-rose-300'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                Losers ({portfolioStats.losersCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                id="treemap-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticker..."
                className={`pl-8 pr-7 py-1 rounded-lg text-xs border bg-neutral-950 border-neutral-800 placeholder-neutral-500 text-neutral-200 focus:outline-none focus:border-blue-500 w-28 sm:w-36`}
              />
              {searchQuery && (
                <button
                  id="treemap-clear-search-btn"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Main Treemap Display Canvas */}
      <div
        ref={treemapCanvasRef}
        id="d3-portfolio-treemap-canvas"
        style={{ height: isFullscreen ? 'calc(100vh - 220px)' : height }}
        className="relative w-full rounded-xl overflow-hidden mt-3 border border-neutral-800/80 bg-neutral-950/70 select-none"
        onMouseLeave={() => setHoveredHolding(null)}
      >
        {/* Zero Holdings State */}
        {enrichedHoldings.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 text-neutral-500 mb-3 shadow-inner">
              <Briefcase className="w-10 h-10 text-blue-400" />
            </div>
            <h4 className="text-base font-bold text-white">No Portfolio Holdings to Display</h4>
            <p className="text-xs text-neutral-400 max-w-md mt-1 mb-5 leading-relaxed">
              Your paper portfolio currently has no open positions. Place a trade or populate our curated 8-asset multi-sector demo portfolio to experience the D3 treemap.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                id="treemap-empty-seed-btn"
                onClick={seedSamplePortfolio}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Load 8-Asset Sample Portfolio</span>
              </button>
              <button
                id="treemap-empty-trade-btn"
                onClick={() => openTradeModal('NVDA', 'BUY')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 flex items-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Paper Trade Any Stock</span>
              </button>
            </div>
          </div>
        ) : filteredHoldings.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <Filter className="w-8 h-8 text-neutral-500 mb-2" />
            <h4 className="text-sm font-bold text-white">No Holdings Match Current Filters</h4>
            <p className="text-xs text-neutral-400 mt-1 mb-3">
              No positions matched query "{searchQuery}" under "{filterMode}" filter.
            </p>
            <button
              id="treemap-reset-filters-btn"
              onClick={() => {
                setSearchQuery('');
                setFilterMode('all');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-800 text-neutral-200 hover:bg-neutral-700 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : treemapLayout ? (
          <>
            {/* Sector / Strategy Group Boundaries (if grouped) */}
            {groupingMode !== 'flat' &&
              treemapLayout.children &&
              treemapLayout.children.map((groupNode) => {
                const gx0 = groupNode.x0;
                const gy0 = groupNode.y0;
                const gw = groupNode.x1 - groupNode.x0;
                const gh = groupNode.y1 - groupNode.y0;
                if (gw <= 0 || gh <= 0) return null;

                const groupTitle = groupNode.data.groupName || groupNode.data.name;

                return (
                  <div
                    key={`group-${groupTitle}`}
                    style={{
                      left: `${gx0}px`,
                      top: `${gy0}px`,
                      width: `${gw}px`,
                      height: `${gh}px`,
                    }}
                    className="absolute pointer-events-none border border-neutral-700/60 rounded-xl overflow-hidden"
                  >
                    <div className="px-2 py-0.5 bg-neutral-900/90 border-b border-neutral-800 text-[10px] font-bold text-neutral-300 uppercase tracking-wider truncate flex items-center justify-between">
                      <span className="truncate">{groupTitle}</span>
                      <span className="text-[9px] font-mono text-neutral-400 font-normal">
                        ${(groupNode.value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                      </span>
                    </div>
                  </div>
                );
              })}

            {/* Treemap Leaf Stock Holding Tiles */}
            {treemapLayout.leaves().map((leaf) => {
              const x0 = leaf.x0;
              const y0 = leaf.y0;
              const w = leaf.x1 - leaf.x0;
              const h = leaf.y1 - leaf.y0;
              if (w < 4 || h < 4) return null;

              const holding = leaf.data.holding;
              if (!holding) return null;

              const symbol = holding.symbol;
              const isSelected = selectedSymbol === symbol;
              const colors = getColorStyle(holding.metricValue);

              // Responsive cell density levels
              const isTiny = w < 65 || h < 45;
              const isSmall = !isTiny && (w < 110 || h < 75);
              const isMedium = !isTiny && !isSmall && (w < 180 || h < 110);
              const isLarge = !isTiny && !isSmall && !isMedium;

              return (
                <div
                  key={holding.id}
                  id={`treemap-holding-tile-${symbol}`}
                  onClick={() => handleTileClick(symbol)}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoveredHolding({
                      holding,
                      x: rect.left + rect.width / 2,
                      y: rect.top,
                    });
                  }}
                  onMouseMove={(e) => {
                    setHoveredHolding((prev) =>
                      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
                    );
                  }}
                  style={{
                    left: `${x0}px`,
                    top: `${y0}px`,
                    width: `${w}px`,
                    height: `${h}px`,
                    backgroundColor: colors.hex,
                  }}
                  className={`absolute cursor-pointer rounded-lg p-2 flex flex-col justify-between overflow-hidden transition-transform duration-150 border select-none group ${
                    isSelected
                      ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-neutral-950 z-30 scale-[1.015] shadow-2xl'
                      : 'hover:z-20 hover:scale-[1.012] hover:shadow-xl'
                  } ${colors.border}`}
                >
                  {/* Top Row: Symbol & Quick Weight Pill */}
                  <div className="flex items-start justify-between gap-1 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span
                          className={`font-black tracking-tight leading-none ${
                            isTiny ? 'text-xs' : isSmall ? 'text-sm' : 'text-base sm:text-lg'
                          } text-white drop-shadow-sm truncate`}
                        >
                          {symbol}
                        </span>
                        {/* Selected Indicator */}
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                        )}
                      </div>
                      {!isTiny && !isSmall && (
                        <div className="text-[10px] text-white/80 font-sans truncate max-w-[140px] mt-0.5">
                          {holding.name}
                        </div>
                      )}
                    </div>

                    {/* Portfolio Weight Badge */}
                    {!isTiny && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/35 text-white/90 font-bold backdrop-blur-xs whitespace-nowrap">
                        {holding.portfolioWeight.toFixed(1)}%
                      </span>
                    )}
                  </div>

                  {/* Middle / Center: Performance Indicator */}
                  <div className="my-auto py-0.5">
                    {/* Performance Metric Display */}
                    <div className="flex items-center gap-1 font-mono">
                      {holding.unrealizedPnl >= 0 ? (
                        <TrendingUp className={`${isTiny ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-white shrink-0`} />
                      ) : (
                        <TrendingDown className={`${isTiny ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-white shrink-0`} />
                      )}
                      <span
                        className={`font-black text-white ${
                          isTiny ? 'text-[11px]' : isSmall ? 'text-xs' : 'text-sm sm:text-base'
                        } drop-shadow-sm whitespace-nowrap`}
                      >
                        {colorMetric === 'todayChangePct' ? (
                          <>
                            {holding.todayChangePercent >= 0 ? '+' : ''}
                            {holding.todayChangePercent.toFixed(2)}%
                          </>
                        ) : colorMetric === 'unrealizedPnlDollar' ? (
                          <>
                            {holding.unrealizedPnl >= 0 ? '+' : '-'}$
                            {Math.abs(holding.unrealizedPnl).toLocaleString('en-US', {
                              maximumFractionDigits: 0,
                            })}
                          </>
                        ) : (
                          <>
                            {holding.unrealizedPnlPercent >= 0 ? '+' : ''}
                            {holding.unrealizedPnlPercent.toFixed(2)}%
                          </>
                        )}
                      </span>
                    </div>

                    {/* Secondary metric for medium and large tiles */}
                    {(isMedium || isLarge) && (
                      <div className="text-[10px] text-white/85 font-mono mt-0.5">
                        {colorMetric === 'unrealizedPnlDollar' ? (
                          `${holding.unrealizedPnlPercent >= 0 ? '+' : ''}${holding.unrealizedPnlPercent.toFixed(1)}% ret`
                        ) : (
                          `${holding.unrealizedPnl >= 0 ? '+' : '-'}$${Math.abs(holding.unrealizedPnl).toLocaleString('en-US', { maximumFractionDigits: 0 })} P&L`
                        )}
                      </div>
                    )}
                  </div>

                  {/* Bottom Row: Market Value & Position Specs */}
                  <div className="pt-0.5 border-t border-white/20 flex items-end justify-between gap-1 text-[10px] font-mono text-white/90">
                    <div className="truncate">
                      <span className="font-bold text-white">
                        ${holding.marketValue.toLocaleString('en-US', {
                          maximumFractionDigits: isTiny ? 0 : 0,
                        })}
                      </span>
                    </div>

                    {isLarge && (
                      <div className="text-[9px] text-white/75 font-sans truncate">
                        {holding.shares} shs @ ${holding.averageEntryPrice.toFixed(2)}
                      </div>
                    )}
                  </div>

                  {/* Strategy Tag Ribbon on top-right for large tiles */}
                  {isLarge && (
                    <div className="absolute bottom-1 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[9px] font-sans px-1.5 py-0.5 rounded bg-black/40 text-white backdrop-blur-xs flex items-center gap-1">
                        <span>Trade</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        ) : null}

        {/* 5. Floating Interactive HUD Tooltip */}
        {hoveredHolding && (
          <div
            id="portfolio-treemap-tooltip"
            style={{
              position: 'fixed',
              left: `${Math.min(window.innerWidth - 300, Math.max(16, hoveredHolding.x - 140))}px`,
              top: `${Math.max(16, hoveredHolding.y - 230)}px`,
            }}
            className="pointer-events-none z-50 w-72 rounded-xl bg-neutral-950/95 border border-neutral-700 shadow-2xl p-3.5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 text-neutral-100"
          >
            {/* Tooltip Header */}
            <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-neutral-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-white">
                    {hoveredHolding.holding.symbol}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 font-sans border border-neutral-700">
                    {hoveredHolding.holding.strategyTag}
                  </span>
                </div>
                <div className="text-xs text-neutral-400 truncate max-w-[180px]">
                  {hoveredHolding.holding.name}
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs font-bold text-white">
                  ${hoveredHolding.holding.currentPrice.toFixed(2)}
                </div>
                <div
                  className={`text-[10px] flex items-center justify-end gap-0.5 ${
                    hoveredHolding.holding.todayChangePercent >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {hoveredHolding.holding.todayChangePercent >= 0 ? '+' : ''}
                  {hoveredHolding.holding.todayChangePercent.toFixed(2)}% today
                </div>
              </div>
            </div>

            {/* Valuation & Performance Breakdown Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-2">
              <div className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800">
                <span className="text-[10px] font-sans text-neutral-400 block">Market Value</span>
                <span className="font-bold text-white">
                  ${hoveredHolding.holding.marketValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[9px] font-sans text-blue-400 block mt-0.5">
                  {hoveredHolding.holding.portfolioWeight.toFixed(2)}% of portfolio
                </span>
              </div>

              <div className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800">
                <span className="text-[10px] font-sans text-neutral-400 block">Unrealized P&L</span>
                <span
                  className={`font-bold ${
                    hoveredHolding.holding.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {hoveredHolding.holding.unrealizedPnl >= 0 ? '+' : ''}$
                  {hoveredHolding.holding.unrealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span
                  className={`text-[9px] font-sans block mt-0.5 ${
                    hoveredHolding.holding.unrealizedPnlPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {hoveredHolding.holding.unrealizedPnlPercent >= 0 ? '+' : ''}
                  {hoveredHolding.holding.unrealizedPnlPercent.toFixed(2)}% return
                </span>
              </div>
            </div>

            {/* Position Details */}
            <div className="space-y-1 text-[11px] text-neutral-300 font-sans pt-1 border-t border-neutral-850">
              <div className="flex justify-between">
                <span className="text-neutral-400">Position Size:</span>
                <span className="font-mono font-medium text-white">
                  {hoveredHolding.holding.shares} shares @ ${hoveredHolding.holding.averageEntryPrice.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Total Cost:</span>
                <span className="font-mono text-neutral-200">
                  ${hoveredHolding.holding.costBasis.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Sector:</span>
                <span className="text-neutral-300 truncate max-w-[150px]">
                  {hoveredHolding.holding.sector}
                </span>
              </div>
              {(hoveredHolding.holding.stopLossPrice || hoveredHolding.holding.takeProfitPrice) && (
                <div className="flex justify-between text-[10px] pt-1">
                  <span className="text-neutral-400">Brackets:</span>
                  <span className="font-mono text-amber-300">
                    SL: ${hoveredHolding.holding.stopLossPrice?.toFixed(2) || '—'} • TP: ${hoveredHolding.holding.takeProfitPrice?.toFixed(2) || '—'}
                  </span>
                </div>
              )}
            </div>

            {/* Tooltip CTA Hint */}
            <div className="mt-2.5 pt-1.5 border-t border-neutral-800 flex items-center justify-between text-[10px] text-neutral-400">
              <span className="text-blue-400 font-semibold flex items-center gap-1">
                <span>Click to select & trade</span>
                <ArrowUpRight className="w-3 h-3" />
              </span>
              <span className="font-mono">NVDA</span>
            </div>
          </div>
        )}
      </div>

      {/* 6. Heatmap Color Legend & Attribution Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-2 border-t border-neutral-800/60 text-[11px] text-neutral-400 font-sans">
        {/* Color Ramp Scale Legend */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Performance Ramp:
          </span>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-mono text-rose-400 font-bold">-12%+</span>
            <div className="flex h-3 rounded overflow-hidden shadow-inner border border-neutral-800">
              <div className="w-4 h-full bg-rose-700" title="Severe Loss (<-12%)"></div>
              <div className="w-4 h-full bg-rose-600" title="Heavy Loss (-5% to -12%)"></div>
              <div className="w-4 h-full bg-rose-800" title="Moderate Loss (-1% to -5%)"></div>
              <div className="w-3 h-full bg-neutral-800" title="Flat (0%)"></div>
              <div className="w-4 h-full bg-emerald-800" title="Moderate Gain (+1% to +5%)"></div>
              <div className="w-4 h-full bg-emerald-700" title="Strong Gain (+5% to +12%)"></div>
              <div className="w-4 h-full bg-emerald-600" title="Exceptional Gain (>+12%)"></div>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 font-bold">+12%+</span>
          </div>
        </div>

        {/* Informational Guidance */}
        <div className="flex items-center gap-3 text-[10px] text-neutral-400 font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span>Area: Market Value</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Green: Profit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>Red: Loss</span>
          </div>
        </div>
      </div>
    </div>
  );
};
