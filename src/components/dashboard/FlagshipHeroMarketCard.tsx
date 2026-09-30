import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { StockSummary, PricePoint, PredictionPoint, TimeFrame, ChartType } from '../../types/stock';
import { InteractiveStockChart, ChartExportHandle } from '../charts/InteractiveStockChart';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { LiveIndicator } from '../common/LiveIndicator';
import { FloatingDataParticles } from '../common/FloatingDataParticles';
import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Activity,
  Layers,
  Sparkles,
  Zap,
  BarChart2,
  Calendar,
  Maximize2,
  Plus,
} from 'lucide-react';

interface FlagshipHeroMarketCardProps {
  stock: StockSummary;
  history?: PricePoint[];
  forecastPoints?: PredictionPoint[];
  timeframe: TimeFrame;
  setTimeframe: (tf: TimeFrame) => void;
  chartType: ChartType;
  setChartType: (ct: ChartType) => void;
  onTrade?: () => void;
  className?: string;
}

export const FlagshipHeroMarketCard: React.FC<FlagshipHeroMarketCardProps> = ({
  stock,
  history = [],
  forecastPoints = [],
  timeframe,
  setTimeframe,
  chartType,
  setChartType,
  onTrade,
  className = '',
}) => {
  const chartRef = useRef<ChartExportHandle>(null);
  const isPositive = (stock.changePercent ?? 0) >= 0;

  const timeframes: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y', 'ALL'];

  return (
    <div
      className={`relative rounded-3xl bg-[#090D15]/95 border border-white/[0.1] p-6 sm:p-8 shadow-2xl backdrop-blur-2xl overflow-hidden space-y-6 ${className}`}
    >
      {/* Behind the chart: subtle floating particles, gradient, fine grid */}
      <FloatingDataParticles count={24} speed={0.3} />
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Top Header Row: Security Identifiers, Price & Live Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-white/[0.08] relative z-10">
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#141B2A] border border-white/[0.1] flex items-center justify-center font-bold text-base font-mono text-white shadow-inner shrink-0">
            {stock.symbol.substring(0, 3)}
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
                {stock.symbol}
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                {stock.exchange}
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/25">
                {stock.sector}
              </span>
              <LiveIndicator status="live" label="NSE / BSE" />
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-medium truncate max-w-sm sm:max-w-md">
              {stock.name}
            </p>
          </div>

          {/* Large Live Price Block */}
          <div className="lg:border-l lg:border-white/[0.08] lg:pl-6">
            <div className="text-3xl sm:text-4xl font-black font-mono text-white font-tabular tracking-tight">
              <AnimatedCounter value={stock.price ?? 0} prefix="₹" decimals={2} />
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold font-tabular mt-0.5">
              <span
                className={`flex items-center gap-0.5 ${
                  isPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {isPositive ? '+' : ''}
                {(stock.changePercent ?? 0).toFixed(2)}%
              </span>
              <span className="text-slate-500">
                (₹{Math.abs(stock.change ?? 0).toFixed(2)})
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-400 text-[11px]">
                Vol: {stock.volume != null ? `${(stock.volume / 1e6).toFixed(1)}M` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls & Quick Order */}
        <div className="flex items-center gap-3">
          {onTrade && (
            <button
              onClick={onTrade}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-blue-500/30 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Quick Trade</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Chart Canvas with Controls */}
      <div className="w-full relative z-10" data-cursor="chart">
        <InteractiveStockChart
          ref={chartRef}
          symbol={stock.symbol}
          history={history}
          forecastPoints={forecastPoints}
        />
      </div>

      {/* Fundamental Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-4 border-t border-white/[0.08] text-xs font-tabular relative z-10">
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">Prev Close</div>
          <div className="font-bold text-white font-mono mt-1">
            ₹{(stock.previousClose ?? stock.price ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">Day High</div>
          <div className="font-bold text-emerald-400 font-mono mt-1">
            ₹{(stock.dayHigh ?? stock.price ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">Day Low</div>
          <div className="font-bold text-rose-400 font-mono mt-1">
            ₹{(stock.dayLow ?? stock.price ?? 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">Volume</div>
          <div className="font-bold text-white font-mono mt-1">
            {stock.volume != null ? `${(stock.volume / 1e6).toFixed(1)}M` : 'N/A'}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">Market Cap</div>
          <div className="font-bold text-white font-mono mt-1">
            {stock.marketCap != null ? `₹${(stock.marketCap / 1e9).toFixed(1)}B` : 'N/A'}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">P/E Ratio</div>
          <div className="font-bold text-white font-mono mt-1">
            {stock.peRatio != null ? `${stock.peRatio.toFixed(1)}x` : 'N/A'}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">52W Range</div>
          <div className="font-bold text-slate-300 font-mono mt-1 truncate">
            {stock.fiftyTwoWeekLow != null && stock.fiftyTwoWeekHigh != null
              ? `₹${stock.fiftyTwoWeekLow.toFixed(0)} - ₹${stock.fiftyTwoWeekHigh.toFixed(0)}`
              : 'N/A'}
          </div>
        </div>
        <div className="bg-[#101522]/80 p-2.5 rounded-xl border border-white/[0.06]">
          <div className="text-[10px] text-slate-400 uppercase font-mono">Div Yield</div>
          <div className="font-bold text-white font-mono mt-1">
            {stock.dividendYield != null
              ? `${(stock.dividendYield * 100).toFixed(2)}%`
              : '0.00%'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlagshipHeroMarketCard;
