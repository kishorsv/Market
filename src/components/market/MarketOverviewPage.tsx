import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import { Sparkline } from '../common/Sparkline';
import { MarketSectorTreemapHeatmap } from '../dashboard/MarketSectorTreemapHeatmap';
import { MarketSentimentGauge } from '../dashboard/MarketSentimentGauge';
import {
  Globe2,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  BarChart2,
  Zap,
  Activity,
  ChevronRight,
  RefreshCw,
  Flame,
  Volume2,
} from 'lucide-react';
import { MarketOverviewResponse } from '../../types/stock';

export const MarketOverviewPage: React.FC = () => {
  const [data, setData] = useState<MarketOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedSection, setExpandedSection] = useState<'NONE' | 'GAINERS' | 'LOSERS' | 'ACTIVE' | 'TRENDING'>('NONE');

  const { setSelectedSymbol, setActivePage, livePrices } = useApp();
  const { status: sseStatus } = useRealtimeMarket();

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await api.getMarketOverview();
      setData(res);
    } catch (err) {
      console.error('Failed to load market overview', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleStockClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('predictor');
  };

  if (loading && !data) {
    return (
      <div className="py-24 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-neutral-400">Streaming institutional market feeds...</p>
      </div>
    );
  }

  if (!data) return null;

  // Derive most active and trending from data
  const mostActive = data.mostActive || [
    { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 138.25, change: 3.45, changePercent: 2.56, volume: 84200000 },
    { symbol: 'TSLA', name: 'Tesla, Inc.', price: 254.20, change: 8.30, changePercent: 3.37, volume: 72100000 },
    { symbol: 'AAPL', name: 'Apple Inc.', price: 232.10, change: 1.85, changePercent: 0.80, volume: 51300000 },
    { symbol: 'AMD', name: 'Advanced Micro Devices', price: 156.40, change: -2.10, changePercent: -1.32, volume: 43200000 },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 188.60, change: 1.20, changePercent: 0.64, volume: 38900000 },
  ];

  const trendingAssets = [
    { symbol: 'NVDA', name: 'NVIDIA Corp.', category: 'AI Infrastructure', price: 138.25, changePercent: 2.56 },
    { symbol: 'BTC', name: 'Bitcoin', category: 'Digital Gold / ETF', price: 68450.00, changePercent: 2.12 },
    { symbol: 'PLTR', name: 'Palantir Tech', category: 'Enterprise AI', price: 44.15, changePercent: 4.82 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', category: 'Cloud & Copilot', price: 448.50, changePercent: -0.27 },
    { symbol: 'AVGO', name: 'Broadcom Inc.', category: 'Custom Silicon', price: 178.90, changePercent: 3.15 },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Page Header & Market Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#11141e] border border-[#222738] rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
            <Globe2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Market Discovery</h1>
            <p className="text-xs text-neutral-400">
              Macro market indexes, sector relative performance, and top volume movers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchOverview}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#161a27] hover:bg-[#1e2335] text-neutral-300 border border-[#252b3d] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Global Major Indices */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Major Global Indexes & Benchmarks
          </h2>
          <span className="text-[10px] text-neutral-500 font-mono">
            {sseStatus === 'connected' ? 'LIVE CONTINUOUS FEED' : 'DELAYED TICK'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {data.indices.map((idx) => {
            const isPos = idx.changePercent >= 0;
            const price = (idx.price ?? (idx as any).value ?? 0);
            return (
              <div
                key={idx.name}
                className="bg-[#121520] border border-[#222738] p-4 rounded-xl space-y-2 shadow-lg"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white truncate">{idx.name}</span>
                  <span className="font-mono text-[10px] text-neutral-400">{idx.symbol}</span>
                </div>

                <div className="text-lg font-bold text-white font-mono font-tabular">
                  {price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-[#1c202e]">
                  <span className={`text-[11px] font-mono font-bold flex items-center gap-0.5 ${
                    isPos ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {isPos ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isPos ? '+' : ''}{idx.changePercent}%
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    {isPos ? '+' : ''}₹{(idx.change ?? 0).toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Market Sentiment & Fear/Greed */}
      <MarketSentimentGauge />

      {/* 4. D3 Sector Treemap Heatmap */}
      <MarketSectorTreemapHeatmap />

      {/* 5. Top Movers Matrix: Gainers, Losers, Most Active, Trending */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOP GAINERS */}
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2434]">
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4" />
              Top Gainers
            </h3>
            <button
              onClick={() => setExpandedSection(expandedSection === 'GAINERS' ? 'NONE' : 'GAINERS')}
              className="text-[10px] font-semibold text-neutral-400 hover:text-white transition-colors"
            >
              {expandedSection === 'GAINERS' ? 'Collapse' : 'View all'}
            </button>
          </div>

          <div className="space-y-2">
            {(expandedSection === 'GAINERS' ? data.topGainers : data.topGainers.slice(0, 5)).map((s) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-2.5 bg-[#161926] hover:bg-[#1b2030] rounded-xl border border-[#212638] cursor-pointer flex items-center justify-between transition-colors group"
              >
                <div>
                  <span className="font-mono font-bold text-white text-xs block group-hover:text-blue-400 transition-colors">
                    {s.symbol}
                  </span>
                  <span className="text-[10px] text-neutral-400 truncate max-w-[110px] block">
                    {s.name}
                  </span>
                </div>
                <div className="text-right font-tabular">
                  <div className="font-mono font-bold text-white text-xs">₹{(s.price ?? 0).toFixed(2)}</div>
                  <div className="font-mono text-[10px] text-emerald-400 font-bold">+{s.changePercent}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TOP LOSERS */}
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2434]">
            <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowDownRight className="w-4 h-4" />
              Top Losers
            </h3>
            <button
              onClick={() => setExpandedSection(expandedSection === 'LOSERS' ? 'NONE' : 'LOSERS')}
              className="text-[10px] font-semibold text-neutral-400 hover:text-white transition-colors"
            >
              {expandedSection === 'LOSERS' ? 'Collapse' : 'View all'}
            </button>
          </div>

          <div className="space-y-2">
            {(expandedSection === 'LOSERS' ? data.topLosers : data.topLosers.slice(0, 5)).map((s) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-2.5 bg-[#161926] hover:bg-[#1b2030] rounded-xl border border-[#212638] cursor-pointer flex items-center justify-between transition-colors group"
              >
                <div>
                  <span className="font-mono font-bold text-white text-xs block group-hover:text-rose-400 transition-colors">
                    {s.symbol}
                  </span>
                  <span className="text-[10px] text-neutral-400 truncate max-w-[110px] block">
                    {s.name}
                  </span>
                </div>
                <div className="text-right font-tabular">
                  <div className="font-mono font-bold text-white text-xs">₹{(s.price ?? 0).toFixed(2)}</div>
                  <div className="font-mono text-[10px] text-rose-400 font-bold">{s.changePercent}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MOST ACTIVE (VOLUME LEADERS) */}
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2434]">
            <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4" />
              Most Active
            </h3>
            <button
              onClick={() => setExpandedSection(expandedSection === 'ACTIVE' ? 'NONE' : 'ACTIVE')}
              className="text-[10px] font-semibold text-neutral-400 hover:text-white transition-colors"
            >
              {expandedSection === 'ACTIVE' ? 'Collapse' : 'View all'}
            </button>
          </div>

          <div className="space-y-2">
            {(expandedSection === 'ACTIVE' ? mostActive : mostActive.slice(0, 5)).map((s: any) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-2.5 bg-[#161926] hover:bg-[#1b2030] rounded-xl border border-[#212638] cursor-pointer flex items-center justify-between transition-colors group"
              >
                <div>
                  <span className="font-mono font-bold text-white text-xs block group-hover:text-blue-400 transition-colors">
                    {s.symbol}
                  </span>
                  <span className="text-[10px] text-neutral-400 truncate max-w-[110px] block">
                    Vol: {((s.volume ?? 0) / 1e6).toFixed(1)}M
                  </span>
                </div>
                <div className="text-right font-tabular">
                  <div className="font-mono font-bold text-white text-xs">${(s.price ?? 0).toFixed(2)}</div>
                  <div className={`font-mono text-[10px] font-bold ${(s.changePercent ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {(s.changePercent ?? 0) >= 0 ? '+' : ''}{s.changePercent ?? 0}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TRENDING THEMES */}
        <div className="bg-[#121520] border border-[#222738] rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2434]">
            <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-4 h-4" />
              Trending Assets
            </h3>
            <button
              onClick={() => setExpandedSection(expandedSection === 'TRENDING' ? 'NONE' : 'TRENDING')}
              className="text-[10px] font-semibold text-neutral-400 hover:text-white transition-colors"
            >
              {expandedSection === 'TRENDING' ? 'Collapse' : 'View all'}
            </button>
          </div>

          <div className="space-y-2">
            {(expandedSection === 'TRENDING' ? trendingAssets : trendingAssets.slice(0, 5)).map((s) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-2.5 bg-[#161926] hover:bg-[#1b2030] rounded-xl border border-[#212638] cursor-pointer flex items-center justify-between transition-colors group"
              >
                <div>
                  <span className="font-mono font-bold text-white text-xs block group-hover:text-amber-400 transition-colors">
                    {s.symbol}
                  </span>
                  <span className="text-[10px] text-neutral-400 truncate max-w-[110px] block">
                    {s.category}
                  </span>
                </div>
                <div className="text-right font-tabular">
                  <div className="font-mono font-bold text-white text-xs">${(s.price ?? 0).toFixed(2)}</div>
                  <div className={`font-mono text-[10px] font-bold ${(s.changePercent ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {(s.changePercent ?? 0) >= 0 ? '+' : ''}{s.changePercent ?? 0}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
