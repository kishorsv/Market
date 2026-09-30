import React from 'react';
import { motion } from 'motion/react';
import { Sparkline } from '../common/Sparkline';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter';

interface MarketCardProps {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  sparklineData?: number[];
  timestamp?: string;
  marketStatus?: string;
  isSelected?: boolean;
  currency?: string;
  onClick?: () => void;
}

export const MarketCard: React.FC<MarketCardProps> = ({
  symbol,
  name,
  price: rawPrice,
  change: rawChange,
  changePercent: rawChangePercent,
  sparklineData,
  timestamp = 'NSE LIVE',
  marketStatus,
  isSelected = false,
  currency = '₹',
  onClick,
}) => {
  const price = typeof rawPrice === 'number' && !isNaN(rawPrice) ? rawPrice : 0;
  const change = typeof rawChange === 'number' && !isNaN(rawChange) ? rawChange : 0;
  const changePercent = typeof rawChangePercent === 'number' && !isNaN(rawChangePercent) ? rawChangePercent : 0;

  const isPositive = changePercent > 0;
  const isNegative = changePercent < 0;
  const isNeutral = changePercent === 0;

  // Fallback synthetic sparkline if no history supplied
  const points =
    sparklineData && sparklineData.length > 2
      ? sparklineData
      : [
          price * (1 - (changePercent / 100) * 0.9),
          price * (1 - (changePercent / 100) * 0.5),
          price * (1 - (changePercent / 100) * 0.7),
          price * (1 - (changePercent / 100) * 0.2),
          price * (1 - (changePercent / 100) * 0.4),
          price,
        ];

  return (
    <motion.div
      onClick={onClick}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      whileTap={{ scale: 0.99 }}
      className={`group relative rounded-xl p-3.5 transition-all duration-200 cursor-pointer flex flex-col justify-between select-none ${
        isSelected
          ? 'bg-[#151B28] border-blue-500/80 shadow-lg shadow-blue-500/15 ring-1 ring-blue-500/50'
          : 'bg-[#10141E]/95 hover:bg-[#151B28] border border-white/[0.08] hover:border-white/20'
      }`}
    >
      {/* Top Row: Symbol, Company Name & Change % Badge */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm font-mono text-white group-hover:text-blue-400 transition-colors truncate">
              {symbol}
            </span>
            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-sm shadow-blue-400" />}
          </div>
          <p className="text-[11px] text-slate-400 truncate max-w-[130px] sm:max-w-[150px]">
            {name}
          </p>
        </div>

        <span
          className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 transition-colors ${
            isPositive
              ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/25'
              : isNegative
              ? 'text-rose-400 bg-rose-500/10 border border-rose-500/25'
              : 'text-slate-400 bg-slate-500/10 border border-slate-500/20'
          }`}
        >
          {isPositive && <ArrowUpRight className="w-3 h-3" />}
          {isNegative && <ArrowDownRight className="w-3 h-3" />}
          {isNeutral && <Minus className="w-3 h-3" />}
          {isPositive ? '+' : ''}
          {changePercent.toFixed(2)}%
        </span>
      </div>

      {/* Middle Row: Animated Current Price & Absolute Change */}
      <div className="my-1.5 flex items-baseline justify-between gap-2 font-tabular">
        <div className="text-lg font-bold font-mono text-white tracking-tight">
          <AnimatedCounter value={price} prefix={currency} decimals={2} />
        </div>
        <span
          className={`text-[11px] font-mono font-semibold ${
            isPositive ? 'text-emerald-400' : isNegative ? 'text-rose-400' : 'text-slate-400'
          }`}
        >
          {isPositive ? '+' : ''}{change >= 0 ? `${currency}${change.toFixed(2)}` : `-${currency}${Math.abs(change).toFixed(2)}`}
        </span>
      </div>

      {/* Bottom Row: Market Status / Timestamp & Sparkline */}
      <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="truncate">{marketStatus || timestamp}</span>
        </div>
        <div className="w-20 h-6 flex items-center justify-end">
          <Sparkline
            data={points}
            width={80}
            height={24}
            isPositive={isPositive}
            color={isPositive ? '#10B981' : isNegative ? '#F43F5E' : '#64748B'}
            strokeWidth={1.5}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default MarketCard;
