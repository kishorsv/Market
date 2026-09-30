import React, { useState } from 'react';
import { motion } from 'motion/react';
import { StockSummary } from '../../types/stock';
import { Sparkline } from '../common/Sparkline';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { LiveIndicator } from '../common/LiveIndicator';
import {
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Filter,
  Flame,
  TrendingUp,
  BarChart2,
  ChevronRight,
} from 'lucide-react';

interface InteractiveMarketGridProps {
  stocks: StockSummary[];
  selectedSymbol: string;
  onSelectStock: (symbol: string) => void;
  className?: string;
}

export const InteractiveMarketGrid: React.FC<InteractiveMarketGridProps> = ({
  stocks,
  selectedSymbol,
  onSelectStock,
  className = '',
}) => {
  const [filterCategory, setFilterCategory] = useState<'ALL' | 'INDICES' | 'LARGE_CAP' | 'GAINERS'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredStocks = stocks.filter((stock) => {
    const matchesSearch =
      stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stock.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (filterCategory === 'INDICES') return stock.sector === 'Benchmark Index' || stock.exchange === 'NSE';
    if (filterCategory === 'GAINERS') return (stock.changePercent ?? 0) > 0;
    if (filterCategory === 'LARGE_CAP') return (stock.marketCap ?? 0) > 1e11;
    return true;
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Category Filter & Search Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-400">
            <BarChart2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Institutional Market Directory
            </h3>
            <p className="text-[11px] text-slate-400 font-mono">
              Live quote depth & volatility across benchmark equities
            </p>
          </div>
        </div>

        {/* Filter Pills & Search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#0D121D] p-1 rounded-xl border border-white/[0.08]">
            {(['ALL', 'INDICES', 'GAINERS', 'LARGE_CAP'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1 text-xs font-mono font-semibold rounded-lg transition-all cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#0D121D] border border-white/[0.08] focus:border-blue-500/50 rounded-xl pl-8 pr-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-none w-36 sm:w-44 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filteredStocks.map((stock) => {
          const isSelected = selectedSymbol === stock.symbol;
          const isPositive = (stock.changePercent ?? 0) >= 0;
          const sparkPoints = [
            (stock.price ?? 100) * (1 - (stock.changePercent ?? 0) / 100 * 0.8),
            (stock.price ?? 100) * (1 - (stock.changePercent ?? 0) / 100 * 0.4),
            (stock.price ?? 100) * (1 - (stock.changePercent ?? 0) / 100 * 0.6),
            (stock.price ?? 100) * (1 - (stock.changePercent ?? 0) / 100 * 0.2),
            stock.price ?? 100,
          ];

          return (
            <motion.div
              key={stock.symbol}
              onClick={() => onSelectStock(stock.symbol)}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className={`group relative rounded-2xl p-4 cursor-pointer transition-all duration-300 border flex flex-col justify-between overflow-hidden select-none ${
                isSelected
                  ? 'bg-[#151D2E] border-blue-500/80 shadow-xl shadow-blue-500/20 ring-1 ring-blue-500/40'
                  : 'bg-[#0B0F17]/90 hover:bg-[#121826] border-white/[0.08] hover:border-white/20 shadow-md'
              }`}
            >
              {/* Subtle hover glowing corner */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/0 group-hover:bg-blue-500/10 rounded-full blur-2xl transition-all duration-300 pointer-events-none" />

              {/* Card Header: Logo/Symbol & % Badge */}
              <div className="flex items-start justify-between gap-2 mb-2 relative z-10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#141B2A] border border-white/[0.1] flex items-center justify-center font-bold text-xs font-mono text-white shadow-inner shrink-0 group-hover:border-blue-500/40 transition-colors">
                    {stock.symbol.substring(0, 3)}
                  </div>
                  <div className="truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm font-mono text-white group-hover:text-blue-400 transition-colors">
                        {stock.symbol}
                      </span>
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-sm shadow-blue-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate max-w-[120px]">
                      {stock.name}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg flex items-center gap-0.5 shrink-0 ${
                    isPositive
                      ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/25'
                      : 'text-rose-400 bg-rose-500/10 border border-rose-500/25'
                  }`}
                >
                  {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {isPositive ? '+' : ''}{(stock.changePercent ?? 0).toFixed(2)}%
                </span>
              </div>

              {/* Price & Sparkline */}
              <div className="my-2 flex items-baseline justify-between gap-3 relative z-10 font-tabular">
                <div>
                  <div className="text-lg font-black font-mono text-white tracking-tight">
                    <AnimatedCounter value={stock.price ?? 0} prefix="₹" decimals={2} />
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Vol: {stock.volume != null ? `${(stock.volume / 1e6).toFixed(1)}M` : 'N/A'}
                  </div>
                </div>

                <div className="w-20 h-7 flex items-center justify-end opacity-85 group-hover:opacity-100 transition-opacity">
                  <Sparkline
                    data={sparkPoints}
                    width={80}
                    height={26}
                    isPositive={isPositive}
                    color={isPositive ? '#10B981' : '#F43F5E'}
                    strokeWidth={1.7}
                  />
                </div>
              </div>

              {/* Bottom Footer: Exchange & Selection Action */}
              <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-slate-400 relative z-10">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>{stock.exchange || 'NSE'} LIVE</span>
                </span>
                <span className="text-blue-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                  Inspect <ChevronRight className="w-3 h-3" />
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default InteractiveMarketGrid;
