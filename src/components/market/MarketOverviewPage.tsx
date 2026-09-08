import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { MarketIndex, SectorPerformance, StockSummary } from '../../types/stock';
import { MarketSentimentGauge } from '../dashboard/MarketSentimentGauge';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Layers,
  Globe2,
  BarChart3,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

export const MarketOverviewPage: React.FC = () => {
  const { setSelectedSymbol, setActivePage } = useApp();
  const [data, setData] = useState<{
    indices: MarketIndex[];
    sectors: SectorPerformance[];
    topGainers: StockSummary[];
    topLosers: StockSummary[];
    highVolume: StockSummary[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadMarket();
  }, []);

  const loadMarket = async () => {
    setIsLoading(true);
    try {
      const res = await api.getMarketOverview();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStockClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('predictor');
  };

  if (!data) {
    return (
      <div className="py-20 text-center text-neutral-400 font-mono">
        Loading Global Market Overview...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Globe2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Global Markets & Sector Heatmap</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Macro market indexes, sector relative performance, and top volume movers.
            </p>
          </div>
        </div>
      </div>

      {/* Global Major Indices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {data.indices.map((idx) => {
          const isPos = idx.changePercent >= 0;
          return (
            <div
              key={idx.name}
              className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-2 shadow-lg"
            >
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="font-semibold text-white">{idx.name}</span>
                <span className="font-mono text-[11px] text-neutral-400">{idx.symbol}</span>
              </div>
              <div className="text-xl font-black text-white font-mono">
                {(idx.price ?? (idx as any).value ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div
                className={`text-xs font-mono font-bold flex items-center gap-1 ${
                  isPos ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isPos ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                <span>
                  {isPos ? '+' : ''}
                  {idx.change.toFixed(2)} ({isPos ? '+' : ''}
                  {idx.changePercent}%)
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Real-Time Market Sentiment Gauge (Fear & Greed Index) */}
      <MarketSentimentGauge />

      {/* Sector Performance Heatmap */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          Sector Performance Heatmap (24h Skew)
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {data.sectors.map((sec) => {
            const isPos = sec.changePercent >= 0;
            return (
              <div
                key={sec.sector}
                className={`p-4 rounded-xl border transition-all ${
                  sec.changePercent >= 1.5
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : isPos
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : sec.changePercent <= -1.5
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}
              >
                <div className="text-xs font-bold text-white truncate">{sec.sector}</div>
                <div className="text-lg font-black font-mono mt-1">
                  {isPos ? '+' : ''}
                  {sec.changePercent}%
                </div>
                <div className="text-[11px] text-neutral-400 mt-2 font-mono flex items-center justify-between">
                  <span>Top: {sec.topStock}</span>
                  <span className="text-white font-bold">{sec.topStockGain}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Movers: Gainers, Losers, High Volume */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Gainers */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4" />
            Top Gainers
          </h3>
          <div className="space-y-2">
            {data.topGainers.map((s) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-3 bg-neutral-950/60 hover:bg-neutral-800/80 rounded-xl border border-neutral-800 cursor-pointer flex items-center justify-between transition-colors"
              >
                <div>
                  <div className="font-mono font-bold text-white text-xs">{s.symbol}</div>
                  <div className="text-[11px] text-neutral-400 truncate max-w-[140px]">{s.name}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-white text-xs">${s.price.toFixed(2)}</div>
                  <div className="font-mono text-xs text-emerald-400 font-bold">+{s.changePercent}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Losers */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
            <ArrowDownRight className="w-4 h-4" />
            Top Losers
          </h3>
          <div className="space-y-2">
            {data.topLosers.map((s) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-3 bg-neutral-950/60 hover:bg-neutral-800/80 rounded-xl border border-neutral-800 cursor-pointer flex items-center justify-between transition-colors"
              >
                <div>
                  <div className="font-mono font-bold text-white text-xs">{s.symbol}</div>
                  <div className="text-[11px] text-neutral-400 truncate max-w-[140px]">{s.name}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-white text-xs">${s.price.toFixed(2)}</div>
                  <div className="font-mono text-xs text-rose-400 font-bold">{s.changePercent}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Most Active (High Volume) */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-4 h-4" />
            Most Active (Volume)
          </h3>
          <div className="space-y-2">
            {data.highVolume.map((s) => (
              <div
                key={s.symbol}
                onClick={() => handleStockClick(s.symbol)}
                className="p-3 bg-neutral-950/60 hover:bg-neutral-800/80 rounded-xl border border-neutral-800 cursor-pointer flex items-center justify-between transition-colors"
              >
                <div>
                  <div className="font-mono font-bold text-white text-xs">{s.symbol}</div>
                  <div className="text-[11px] text-neutral-400 truncate max-w-[140px]">
                    Vol: {(s.volume / 1e6).toFixed(1)}M
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-white text-xs">${s.price.toFixed(2)}</div>
                  <div
                    className={`font-mono text-xs font-bold ${
                      s.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {s.changePercent >= 0 ? '+' : ''}
                    {s.changePercent}%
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
